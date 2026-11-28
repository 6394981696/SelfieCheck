
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "./store/store";
import CustomerPage from "./pages/CustomerPage";
import Login from "./pages/Login";
import ReviewerDashboard from "./pages/ReviewerDashboard";
import ApproverDashboard from "./pages/ApproverDashboard";

function App() {
  const user = useSelector((state: RootState) => state.auth.user);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/customer" element={<CustomerPage />} />

        <Route
          path="/reviewer"
          element={
            user?.role === "reviewer" ? (
              <ReviewerDashboard />
            ) : (
              <Navigate to="/" />
            )
          }
        />

        <Route
          path="/approver"
          element={
            user?.role === "approver" ? (
              <ApproverDashboard />
            ) : (
              <Navigate to="/" />
            )
          }
        />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
