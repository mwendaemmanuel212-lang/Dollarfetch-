import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WALLETS = {
  TRC20: "TFugFLXaV7vfkYSxqqDrGsGcVZUr26jpjy",
  BEP20: "0x030E69AC0C09E09afF0e4969238b49524A1a5Df9",
};

const CONTRACTS = {
  TRC20: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
  BEP20: "0x55d398326f99059ff775485246999027b3197955",
};

const PACKAGES = [0.76, 1, 1.5, 2, 5, 7, 8, 9, 10, 15];

const TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

function fail(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status });
}

export async function POST(request: NextRequest) {
  try {
    const token = (request.headers.get("authorization") || "")
      .replace(/^Bearer /i, "")
      .trim();

    if (!token) return fail("Please log in again.", 401);

    const body = await request.json();
    const network = String(body.network || "");
    const txHash = String(body.tx_hash || "").trim();
    const packageUsd = Number(body.package_usd);

    if (network !== "TRC20" && network !== "BEP20") {
      return fail("Unsupported payment network.");
    }

    if (!PACKAGES.includes(packageUsd)) {
      return fail("Invalid proxy package.");
    }

    if (!/^[a-fA-F0-9]{64}$/.test(txHash)) {
      return fail("Invalid transaction hash.");
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

    if (!supabaseUrl || !anonKey || !serviceKey) {
      throw new Error("Supabase server configuration is missing.");
    }

    const auth = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false },
    });

    const { data: authData, error: authError } =
      await auth.auth.getUser(token);

    if (authError || !authData.user) {
      return fail("Your session is invalid. Please log in again.", 401);
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });

    const normalizedHash = txHash.toLowerCase();
    let fromAddress = "";
    let actualAmount = 0;
    let blockNumber = 0;

    if (network === "TRC20") {
      const cf = await getCloudflareContext({ async: true });
      const env = cf.env as Record<string, unknown>;
      const apiKey = String(env.TRONGRID_API_KEY || "").trim();

      if (!apiKey) {
        throw new Error("TRON verification is unavailable.");
      }

      const response = await fetch(
        `https://api.trongrid.io/v1/transactions/${normalizedHash}/events?only_confirmed=true&limit=200`,
        {
          headers: {
            Accept: "application/json",
            "TRON-PRO-API-KEY": apiKey,
          },
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error("Could not check the TRON transaction.");
      }

      const result = await response.json();

      const event = (result.data || []).find((item: any) => {
        const data = item.result || {};

        return (
          String(item.transaction_id || "").toLowerCase() === normalizedHash &&
          String(item.contract_address || "").toLowerCase() ===
            CONTRACTS.TRC20.toLowerCase() &&
          String(item.event_name || "").toLowerCase() === "transfer" &&
          String(data.to || "").toLowerCase() ===
            WALLETS.TRC20.toLowerCase()
        );
      });

      if (!event) {
        return fail("No confirmed USDT transfer to GigNest was found.");
      }

      actualAmount = Number(event.result.value) / 1_000_000;
      fromAddress = String(event.result.from || "");
      blockNumber = Number(event.block_number || 0);
    } else {
      const rpc = "https://bsc-dataseed.binance.org/";

      const receiptResponse = await fetch(rpc, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "eth_getTransactionReceipt",
          params: [normalizedHash],
        }),
        cache: "no-store",
      });

      if (!receiptResponse.ok) {
        throw new Error("Could not check the BNB Smart Chain transaction.");
      }

      const receiptData = await receiptResponse.json();
      const receipt = receiptData.result;

      if (!receipt || receipt.status !== "0x1") {
        return fail("Transaction is missing or unsuccessful.");
      }

      const blockResponse = await fetch(rpc, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "eth_blockNumber",
          params: [],
        }),
        cache: "no-store",
      });

      const blockData = await blockResponse.json();

      if (!blockData.result) {
        throw new Error("Could not check transaction confirmations.");
      }

      const currentBlock = Number(BigInt(blockData.result));
      blockNumber = Number(BigInt(receipt.blockNumber));

      if (currentBlock - blockNumber < 15) {
        return fail("Transaction needs more confirmations. Try again shortly.");
      }

      const recipient = WALLETS.BEP20
        .slice(2)
        .toLowerCase()
        .padStart(64, "0");

      const transfer = (receipt.logs || []).find((log: any) =>
        String(log.address).toLowerCase() === CONTRACTS.BEP20.toLowerCase() &&
        String(log.topics?.[0]).toLowerCase() === TRANSFER_TOPIC &&
        String(log.topics?.[2]).slice(-40).toLowerCase() === recipient
      );

      if (!transfer) {
        return fail("No matching USDT transfer to GigNest was found.");
      }

      actualAmount =
        Number(BigInt(transfer.data)) / Math.pow(10, 18);

      fromAddress = "0x" + String(transfer.topics[1]).slice(-40);
    }

    if (
      !fromAddress ||
      !blockNumber ||
      !Number.isFinite(actualAmount) ||
      Math.abs(actualAmount - packageUsd) > 0.000001
    ) {
      return fail("The blockchain payment does not match the selected plan.");
    }

    const { data: passId, error: activationError } = await admin.rpc(
      "activate_gignest_crypto_proxy",
      {
        p_user_id: authData.user.id,
        p_network: network,
        p_tx_hash: normalizedHash,
        p_from_address: fromAddress,
        p_to_address: WALLETS[network],
        p_token_contract: CONTRACTS[network],
        p_amount: actualAmount,
        p_block_number: blockNumber,
      }
    );

    if (activationError) {
      if (
        activationError.code === "23505" ||
        activationError.message?.toLowerCase().includes("duplicate")
      ) {
        return fail("This transaction has already been used.");
      }

      throw new Error(activationError.message);
    }

    return NextResponse.json({
      success: true,
      pass_id: passId,
      message: "USDT payment verified. Your proxy plan is activated.",
    });
  } catch (error) {
    console.error("Crypto proxy verification error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Payment verification failed.",
      },
      { status: 500 }
    );
  }
            }
