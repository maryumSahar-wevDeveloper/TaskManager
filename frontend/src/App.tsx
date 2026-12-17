import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { TasksPage } from "./pages/TasksPage";
import { AdminPage } from "./pages/AdminPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { TaskModal, TaskValues } from "./components/TaskModal";
import { api } from "./services/api";
import { Task } from "./types";

function Workspace() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const reload = useCallback(async () => {
    const response = await api<{ tasks: Task[] }>("/tasks");
    setTasks(response.tasks);
  }, []);
  useEffect(() => {
    setLoading(true);
    reload().catch((err) => setError(err instanceof Error ? err.message : "Could not load tasks")).finally(() => setLoading(false));
  }, [reload]);
  async function create(values: TaskValues) {
    await api("/tasks", { method: "POST", body: JSON.stringify({ ...values, dueDate: values.dueDate ? new Date(`${values.dueDate}T00:00:00.000Z`).toISOString() : "" }) });
    await reload();
  }
  if (loading) return <div className="loading-screen">Loading your workspace…</div>;
  if (error) return <div className="loading-screen"><div><h2>Couldn’t load your tasks</h2><p>{error}</p><button className="button button-primary" onClick={() => { setError(""); setLoading(true); reload().catch((err) => setError(err.message)).finally(() => setLoading(false)); }}>Try again</button></div></div>;
  return <>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage tasks={tasks} onCreate={() => setCreating(true)} />} />
        <Route path="tasks" element={<TasksPage tasks={tasks} reload={reload} />} />
        {user?.role === "admin" && <Route path="admin" element={<AdminPage reloadTasks={reload} />} />}
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    {creating && <TaskModal task={null} onClose={() => setCreating(false)} onSave={create} />}
  </>;
}

function AppRoutes() {
  return <Routes>
    <Route path="/login" element={<AuthPage />} />
    <Route path="/register" element={<AuthPage register />} />
    <Route element={<ProtectedRoute />}><Route path="/*" element={<Workspace />} /></Route>
  </Routes>;
}

export default function App() {
  return <AuthProvider><BrowserRouter><AppRoutes /></BrowserRouter></AuthProvider>;
}
