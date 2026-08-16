import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Nav } from "./components/Nav";
import { useAuth } from "./context/AuthContext";
import { EventDetail } from "./pages/EventDetail";
import { Events } from "./pages/Events";
import { Login } from "./pages/Login";
import { Overview } from "./pages/Overview";
import { RecordHistory } from "./pages/RecordHistory";
import { Sources } from "./pages/Sources";
import { Verify } from "./pages/Verify";

function ProtectedLayout() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-ink-950">
      <Nav />
      <Outlet />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<Overview />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/:id" element={<EventDetail />} />
        <Route path="/records/:model/:recordId" element={<RecordHistory />} />
        <Route path="/verify" element={<Verify />} />
        <Route path="/sources" element={<Sources />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
