
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function AdminTasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [reward, setReward] = useState("0.10");
  const [minutes, setMinutes] = useState("5");
  const [country, setCountry] = useState("Kenya");
  const [plan, setPlan] = useState("0.76");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function loadTasks() {
    const { data, error } = await supabase
      .from("survey_offers")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) setMessage(error.message);
    else setTasks(data || []);
  }

  useEffect(() => {
    loadTasks();
  }, []);

  async function publishTask(e: any) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    const { error } = await supabase.from("survey_offers").insert({
      title,
      description,
      survey_url: url,
      partner_name: "GigNest",
      reward_amount: Number(reward),
      estimated_minutes: Number(minutes),
      country,
      package_usd: Number(plan),
      status: "active"
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Task published successfully.");
      setTitle("");
      setDescription("");
      setUrl("");
      await loadTasks();
    }

    setBusy(false);
  }

  async function toggleTask(task: any) {
    const { error } = await supabase
      .from("survey_offers")
      .update({
        status: task.status === "active" ? "paused" : "active"
      })
      .eq("id", task.id);

    if (error) setMessage(error.message);
    else loadTasks();
  }

  const field: any = {
    width: "100%",
    padding: 12,
    margin: "7px 0 14px",
    border: "1px solid #ccc",
    borderRadius: 9,
    boxSizing: "border-box"
  };

  return (
    <main style={{padding:18,maxWidth:750,margin:"auto",color:"#172033"}}>
      <a href="/admin">← Admin Dashboard</a>
      <h1>GigNest Task Manager</h1>

      <form onSubmit={publishTask}>
        <h2>Create a task</h2>

        <label>Task title</label>
        <input required style={field} value={title}
          onChange={e=>setTitle(e.target.value)} />
        <label>Full task instructions (required)</label>
        <textarea
          required
          minLength={40}
          rows={9}
          style={field}
          value={description}
          onChange={e=>setDescription(e.target.value)}
          placeholder={`Explain exactly what the member must do.

STEP 1: Open the task website.
STEP 2: Explain what to inspect, research or complete.
STEP 3: List the questions they must answer.
STEP 4: Explain what evidence or screenshots to provide.
STEP 5: Explain the required submission format.`}
        />

        <label>Actual task website or assignment URL</label>
        <input
          required
          type="url"
          style={field}
          value={url}
          onChange={e=>setUrl(e.target.value)}
          placeholder="https://example.com/actual-task"
        />

        <label>Reward in USD</label>
        <input required type="number" min="0.01" step="0.01"
          style={field} value={reward}
          onChange={e=>setReward(e.target.value)} />

        <label>Estimated minutes</label>
        <input required type="number" min="1" style={field}
          value={minutes} onChange={e=>setMinutes(e.target.value)} />

        <label>Country</label>
        <input style={field} value={country}
          onChange={e=>setCountry(e.target.value)} />

        <label>Required Proxy Plan</label>
        <select style={field} value={plan}
          onChange={e=>setPlan(e.target.value)}>
                    <option value="0.76">$0.76 — SRP</option>
          <option value="1">$1.00 — DCP</option>
          <option value="1.5">$1.50 — RRP</option>
          <option value="2">$2.00 — PRP</option>
          <option value="5">$5.00 — RCP</option>
          <option value="7">$7.00 — ELP</option>
          <option value="8">$8.00 — Signature Research Proxy</option>
          <option value="9">$9.00 — Advanced Elite Proxy</option>
          <option value="10">$10.00 — Premium Xperience Proxy</option>
          <option value="15">$15.00 — Ultimate VIP Proxy</option>
        </select>

        <button disabled={busy} style={{
          width:"100%",padding:14,background:"#4f46e5",
          color:"white",border:0,borderRadius:10,fontWeight:800
        }}>
          {busy ? "Publishing..." : "PUBLISH TASK"}
        </button>
      </form>

      <p>{message}</p>
      <h2>Published tasks</h2>

      {tasks.map(task=>(
        <section key={task.id} style={{
          padding:14,border:"1px solid #ddd",
          borderRadius:12,marginBottom:12
        }}>
          <strong>{task.title}</strong>
          <p>${Number(task.reward_amount).toFixed(2)} reward · Plan ${Number(task.package_usd).toFixed(2)}</p>
          <p>Status: {task.status}</p>
          <button onClick={()=>toggleTask(task)}>
            {task.status === "active" ? "PAUSE TASK" : "PUBLISH TASK"}
          </button>
        </section>
      ))}
    </main>
  );
          }
