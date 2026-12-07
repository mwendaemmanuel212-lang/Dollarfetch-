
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

const TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function POST(request: NextRequest) {
  try {
    const token = (request.headers.get("authorization") || "")
      .replace(/^Bearer /i, "")
      .trim();

    if (!token) return fail("Please log in again.", 401);

    const body = await request.json();
    const network = String(body.network || "");
    const txHash = String(body.tx_hash || "").trim().toLowerCase();
    const submittedAmount = Number(body.amount);

    if (network !== "TRC20" && network !== "BEP20") {
      return fail("Unsupported network.");
    }

    if (!Number.isFinite(submittedAmount) || submittedAmount <= 0) {
      return fail("Enter a valid deposit amount.");
    }

    if (!/^[a-f0-9]{64}$/.test(txHash)) {
      return fail("Invalid transaction hash.");
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

    if (!url || !anon || !service) {
      throw new Error("Supabase configuration is missing.");
    }

    const auth = createClient(url, anon, {
      auth: { persistSession: false },
    });

    const { data: authData, error: authError } =
      await auth.auth.getUser(token);

    if (authError || !authData.user) {
      return fail("Your login session is invalid. Log in again.", 401);
    }

    const admin = createClient(url, service, {
      auth: { persistSession: false },
    });

    let fromAddress = "";
    let actualAmount = 0;
    let blockNumber = 0;
    const tokenContract = CONTRACTS[network];

    if (network === "TRC20") {
      const cf = await getCloudflareContext({ async: true });
      const env = cf.env as Record<string, unknown>;
      const apiKey = String(env.TRONGRID_API_KEY || "").trim();

      if (!apiKey) {
        throw new Error("TRONGRID_API_KEY is missing in Cloudflare.");
      }

      // Look up events for this exact transaction hash.
      const eventUrl =
        `https://api.trongrid.io/v1/transactions/${txHash}/events` +
        "?only_confirmed=true&limit=200";

      const response = await fetch(eventUrl, {
        headers: {
          Accept: "application/json",
          "TRON-PRO-API-KEY": apiKey,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Could not check the TRON transaction. Try again later.");
      }

      const result = await response.json();

      const event = (result.data || []).find((item: any) => {
        const eventResult = item.result || {};

        return (
          String(item.transaction_id || "").toLowerCase() === txHash &&
          String(item.contract_address || "").toLowerCase() ===
            CONTRACTS.TRC20.toLowerCase() &&
          String(item.event_name || "").toLowerCase() === "transfer" &&
          String(eventResult.to || "").toLowerCase() ===
            WALLETS.TRC20.toLowerCase()
        );
      });

      if (!event) {
        return fail(
          "No confirmed USDT transfer to the GigNest TRON wallet was found."
        );
      }

      const eventResult = event.result || {};

      actualAmount =
        Number(eventResult.value) / 1_000_000;

      fromAddress = String(eventResult.from || "");
      blockNumber = Number(event.block_number || 0);

      if (!fromAddress || !blockNumber) {
        return fail("The TRON transaction details are incomplete.");
      }
    } else {
      const response = await fetch("https://bsc-dataseed.binance.org/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "eth_getTransactionReceipt",
          params: [txHash],
        }),
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Could not check BNB Smart Chain. Try again.");
      }

      const receiptResult = await response.json();
      const receipt = receiptResult.result;

      if (!receipt || receipt.status !== "0x1") {
        return fail("Transaction is missing or was not successful.");
      }

      const currentResponse = await fetch(
        "https://bsc-dataseed.binance.org/",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 2,
            method: "eth_blockNumber",
            params: [],
          }),
          cache: "no-store",
        }
      );

      if (!currentResponse.ok) {
        throw new Error("Could not check BNB block confirmations.");
      }

      const currentResult = await currentResponse.json();

      if (!currentResult.result) {
        throw new Error("Could not read the current BNB block.");
      }

      const currentBlock = Number(BigInt(currentResult.result));
      blockNumber = Number(BigInt(receipt.blockNumber));

      if (currentBlock - blockNumber < 15) {
        return fail(
          "Transaction is not confirmed enough yet. Try again shortly."
        );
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
        return fail("No matching BSC-USD transfer to GigNest was found.");
      }

      actualAmount =
        Number(BigInt(transfer.data)) / Math.pow(10, 18);

      fromAddress = "0x" + String(transfer.topics[1]).slice(-40);
    }

    if (
      !Number.isFinite(actualAmount) ||
      actualAmount <= 0 ||
      Math.abs(actualAmount - submittedAmount) > 0.00001
    ) {
      return fail(
        "The submitted amount does not match the blockchain transfer."
      );
    }

    const { data: depositId, error: creditError } = await admin.rpc(
      "credit_gignest_crypto_deposit",
      {
        p_user_id: authData.user.id,
        p_network: network,
        p_tx_hash: txHash,
        p_from_address: fromAddress,
        p_to_address: WALLETS[network],
        p_token_contract: tokenContract,
        p_amount: actualAmount,
        p_block_number: blockNumber,
      }
    );

    if (creditError) {
      if (creditError.message?.includes("already been used")) {
        return fail("This transaction has already been credited.");
      }

      throw new Error(creditError.message);
    }

    return NextResponse.json({
      success: true,
      message: `${actualAmount.toFixed(2)} transfer verified and credited.`,
      deposit_id: depositId,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Deposit verification failed.";

    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
