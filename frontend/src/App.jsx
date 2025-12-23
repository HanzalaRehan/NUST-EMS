import { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useAuthStore } from "./stores";
import { socketService } from "./services";
import { MainLayout } from "./components/layout";
import { ProtectedRoute, LoadingSpinner } from "./components/common";
import {
  Home,
  Login,
  Register,
  Profile,
  Notifications,
  SocietyDetail,
  NotFound,
} from "./pages";

function App() {
  const { isAuthenticated, isLoading, user, checkAuth } = useAuthStore();

  // Check authentication on mount
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Connect to socket when authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      socketService.connect();

      return () => {
        socketService.disconnect();
      };
    }
  }, [isAuthenticated, user]);

  // Show loading spinner while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        {/* Toast notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#fff",
              color: "#363636",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
            },
            success: {
              iconTheme: {
                primary: "#10B981",
                secondary: "#fff",
              },
            },
            error: {
              iconTheme: {
                primary: "#EF4444",
                secondary: "#fff",
              },
            },
          }}
        />

        <Routes>
          {/* Public routes */}
          <Route
            path="/login"
            element={isAuthenticated ? <Navigate to="/" replace /> : <Login />}
          />
          <Route
            path="/register"
            element={
              isAuthenticated ? <Navigate to="/" replace /> : <Register />
            }
          />

          {/* Routes with layout */}
          <Route element={<MainLayout />}>
            {/* Home - accessible to all */}
            <Route path="/" element={<Home />} />

            {/* Society routes */}
            <Route path="/societies/:societyId" element={<SocietyDetail />} />
            <Route
              path="/societies/:societyId/channels/:channelId"
              element={<SocietyDetail />}
            />

            {/* Protected routes */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <Notifications />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
