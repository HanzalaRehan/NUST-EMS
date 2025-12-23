import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import { useAuthStore, useNotificationStore } from "../../stores";
import { socketService } from "../../services";

const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isAuthenticated } = useAuthStore();
  const { fetchUnreadCount, addNotification } = useNotificationStore();

  useEffect(() => {
    if (isAuthenticated) {
      // Fetch notification count
      fetchUnreadCount();

      // Listen for new notifications
      socketService.onNotification((notification) => {
        addNotification(notification);
      });
    }

    return () => {
      socketService.off("notification");
    };
  }, [isAuthenticated, fetchUnreadCount, addNotification]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar onMenuClick={() => setSidebarOpen(true)} />

      <div className="flex">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="flex-1 min-h-[calc(100vh-4rem)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
