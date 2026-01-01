"use client";

import { useEffect, useState } from "react";
import { auth, db } from "../../firebase";
import {
  addDoc,
  collection,
  getDocs,
  query,
  where,
  deleteDoc,
  doc,
  updateDoc,   // 👈 update added
} from "firebase/firestore";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const [task, setTask] = useState("");
  const [tasks, setTasks] = useState([]);
  const router = useRouter();

  // 🔐 Auth check + fetch tasks
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.push("/login");
      } else {
        fetchTasks(user.uid);
      }
    });
    return () => unsub();
  }, []);

  // 📥 Fetch tasks
  const fetchTasks = async (uid) => {
    const q = query(
      collection(db, "tasks"),
      where("uid", "==", uid)
    );
    const snapshot = await getDocs(q);
    setTasks(
      snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }))
    );
  };

  // ➕ Add task
  const addTask = async () => {
    if (!task) return;
    const user = auth.currentUser;
    if (!user) return;

    await addDoc(collection(db, "tasks"), {
      title: task,
      uid: user.uid,
      status: "pending",
      createdAt: new Date(),
    });

    setTask("");
    fetchTasks(user.uid);
  };

  // ❌ Delete task
  const deleteTask = async (id) => {
    await deleteDoc(doc(db, "tasks", id));
    setTasks(tasks.filter((t) => t.id !== id));
  };

  // 🚪 Logout
  const logout = async () => {
    await signOut(auth);
    router.push("/login");
  };

  const toggleStatus = async (id, currentStatus) => {
    const taskRef = doc(db, "tasks", id);
  
    await updateDoc(taskRef, {
      status: currentStatus === "pending" ? "completed" : "pending",
    });
  
    setTasks(
      tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              status:
                t.status === "pending" ? "completed" : "pending",
            }
          : t
      )
    );
  };  
  
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-6 rounded-xl shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-4">
          Task Manager Dashboard
        </h2>
  
        <input
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="Enter your task"
          className="w-full border p-2 rounded mb-3"
        />
  
        <button
          onClick={addTask}
          className="w-full bg-blue-600 text-white py-2 rounded mb-4 hover:bg-blue-700"
        >
          Add Task
        </button>
  
        <ul>
          {tasks.map((t) => (
            <li
            key={t.id}
            className="flex justify-between items-center border-b py-2"
          >
            <span
              className={
                t.status === "completed"
                  ? "line-through text-gray-500"
                  : ""
              }
            >
              {t.title}
            </span>
          
            <div className="space-x-2">
              <button
                onClick={() => toggleStatus(t.id, t.status)}
                className="px-2 py-1 bg-blue-500 text-white rounded"
              >
                {t.status === "pending" ? "Complete" : "Undo"}
              </button>
          
              <button
                onClick={() => deleteTask(t.id)}
                className="px-2 py-1 bg-red-500 text-white rounded"
              >
                Delete
              </button>
            </div>
          </li>          
          ))}
        </ul>
  
        <button
          onClick={logout}
          className="w-full mt-4 bg-gray-800 text-white py-2 rounded"
        >
          Logout
        </button>
      </div>
    </div>
  );
}