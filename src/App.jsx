import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AdminRoute } from "./components/AdminRoute";
import { Layout } from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Projects from "./pages/Projects";
import Payments from "./pages/Payments";
import Billing from "./pages/Billing";
import Deliverables from "./pages/Deliverables";
import Renewals from "./pages/Renewals";
import Support from "./pages/Support";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import EditProfile from "./pages/EditProfile";
import AddProfile from "./pages/AddProfile";
import AddProjects from "./pages/AddProjects";
import ProjectEdit from "./pages/ProjectEdit";
import DeliverableEdit from "./pages/DeliverableEdit";
import DeliverableView from "./pages/DeliverableView";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/" element={<ProtectedRoute><AdminRoute><Layout><Dashboard /></Layout></AdminRoute></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><AdminRoute><Layout><Profile /></Layout></AdminRoute></ProtectedRoute>} />
            <Route
              path="/edit-profile/:projectId"
              element={<ProtectedRoute><AdminRoute><Layout><EditProfile /></Layout></AdminRoute></ProtectedRoute>}
            />
            <Route path="/add-profile" element={<ProtectedRoute><AdminRoute><Layout><AddProfile /></Layout></AdminRoute></ProtectedRoute>} />
            <Route path="/projects" element={<ProtectedRoute><Layout><Projects /></Layout></ProtectedRoute>} />
            <Route path="/project-edit/:projectId" element={<ProtectedRoute><AdminRoute><Layout><ProjectEdit /></Layout></AdminRoute></ProtectedRoute>} />
            {/* /add-projects: accessible to all roles — clients use it to VIEW project details (clicking a row).
                 Admin-only controls (Add Milestone, Add Entry, Edit, Delete) are hidden inside the page itself. */}
            <Route path="/add-projects" element={<ProtectedRoute><Layout><AddProjects /></Layout></ProtectedRoute>} />
            <Route path="/deliverables" element={<ProtectedRoute><AdminRoute><Layout><Deliverables /></Layout></AdminRoute></ProtectedRoute>} />
            <Route path="/deliverables/edit/:id" element={<ProtectedRoute><AdminRoute><Layout><DeliverableEdit /></Layout></AdminRoute></ProtectedRoute>} />
            <Route path="/deliverables/view/:id" element={<ProtectedRoute><AdminRoute><Layout><DeliverableView /></Layout></AdminRoute></ProtectedRoute>} />
            <Route path="/payments" element={<ProtectedRoute><Layout><Payments /></Layout></ProtectedRoute>} />
            <Route path="/billing/:invoiceId" element={<ProtectedRoute><Layout><Billing /></Layout></ProtectedRoute>} />
            <Route path="/renewals" element={<ProtectedRoute><Layout><Renewals /></Layout></ProtectedRoute>} />
            <Route path="/support" element={<ProtectedRoute><Layout><Support /></Layout></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;