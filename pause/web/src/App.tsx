import type { ReactNode } from "react";
import { Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { getPlayerId } from "./api";
import BoardPage from "./pages/BoardPage";
import JoinPage from "./pages/JoinPage";
import OutcomePage from "./pages/OutcomePage";
import PlayPage from "./pages/PlayPage";
import ProfilePage from "./pages/ProfilePage";
import TodayPage from "./pages/TodayPage";

function Guard({ children }: { children: ReactNode }) {
  if (!getPlayerId()) return <Navigate to="/join" replace />;
  return children;
}

function Shell({ children }: { children: ReactNode }) {
  const loc = useLocation();
  const hideNav = loc.pathname === "/join" || loc.pathname.startsWith("/play");
  return (
    <div className="device">
      <div className="grain" aria-hidden />
      {children}
      {!hideNav && (
        <nav className="dock">
          <NavLink to="/" end>
            Today
          </NavLink>
          <NavLink to="/board">Board</NavLink>
          <NavLink to="/you">You</NavLink>
        </nav>
      )}
    </div>
  );
}

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/join" element={<JoinPage />} />
        <Route
          path="/"
          element={
            <Guard>
              <TodayPage />
            </Guard>
          }
        />
        <Route
          path="/play"
          element={
            <Guard>
              <PlayPage />
            </Guard>
          }
        />
        <Route
          path="/outcome"
          element={
            <Guard>
              <OutcomePage />
            </Guard>
          }
        />
        <Route
          path="/board"
          element={
            <Guard>
              <BoardPage />
            </Guard>
          }
        />
        <Route
          path="/you"
          element={
            <Guard>
              <ProfilePage />
            </Guard>
          }
        />
      </Routes>
    </Shell>
  );
}
