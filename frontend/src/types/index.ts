export interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt?: string;
}

export type TaskStatus = "Pending" | "In Progress" | "Completed";
export type Priority = "Low" | "Medium" | "High";
export interface Task {
  _id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  attachment?: { key: string; originalName: string; mimeType: string; size: number };
  createdBy: User | string;
}
