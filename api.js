import axios from "axios";

const API_URL = "http://localhost:5000";
const TOKEN_KEY = "token";
const REFRESH_KEY = "refreshToken";

// --- Storage utilities ---
export const readTokenFromStorage = () => {
  return (
    localStorage.getItem(TOKEN_KEY) ||
    localStorage.getItem("authToken") ||
    sessionStorage.getItem(TOKEN_KEY) ||
    sessionStorage.getItem("authToken") ||
    null
  );
};



export const readTenantIdFromStorage = () => {
  try {
    const raw = localStorage.getItem('authUser') || localStorage.getItem('user');
    if (!raw) return null;
    const user = JSON.parse(raw);
    return user?._id || user?.id || user?.user_id || user?.userId || null;
  } catch (e) {
    console.warn('readTenantIdFromStorage: failed to parse stored user', e);
    return null;
  }
};

const readRefreshFromStorage = () => {
  return localStorage.getItem(REFRESH_KEY) || sessionStorage.getItem(REFRESH_KEY) || null;
};

const saveTokensToStorage = ({ token, refreshToken, persist = true }) => {
  const storage = persist ? localStorage : sessionStorage;
  const other = persist ? sessionStorage : localStorage;
  if (token) storage.setItem(TOKEN_KEY, token);
  if (refreshToken) storage.setItem(REFRESH_KEY, refreshToken);
  other.removeItem(TOKEN_KEY);
  other.removeItem(REFRESH_KEY);
};

export const clearAuthStorage = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_KEY);
};

export const getAuthHeaders = () => {
  const token = readTokenFromStorage();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// --- Axios instance with auth handling ---
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

const tryRefreshToken = async () => {
  const refreshToken = readRefreshFromStorage();
  if (!refreshToken) return false;
  try {
    const resp = await axios.post(`${API_URL}/api/auth/refresh`, { refreshToken }, { headers: { "Content-Type": "application/json" } });
    const newToken = resp?.data?.token ?? resp?.data?.accessToken;
    const newRefresh = resp?.data?.refreshToken ?? null;
    if (!newToken) return false;
    saveTokensToStorage({ token: newToken, refreshToken: newRefresh, persist: true });
    return true;
  } catch (err) {
    clearAuthStorage();
    return false;
  }
};

api.interceptors.request.use(async (config) => {
  let token = readTokenFromStorage();
  if (!token && !config.url?.includes("/api/auth/refresh")) {
    const refreshed = await tryRefreshToken();
    if (refreshed) token = readTokenFromStorage();
  }
  if (token) config.headers = { ...(config.headers || {}), Authorization: `Bearer ${token}` };
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    if (status === 401 && original && !original._retry) {
      original._retry = true;
      const refreshed = await tryRefreshToken();
      if (refreshed) {
        const token = readTokenFromStorage();
        if (token) original.headers = { ...(original.headers || {}), Authorization: `Bearer ${token}` };
        return api(original);
      }
      clearAuthStorage();
      return Promise.reject(new Error("Unauthorized. Please login again."));
    }
    if (status === 403) {
      clearAuthStorage();
      return Promise.reject(new Error("Forbidden. Check permissions."));
    }
    return Promise.reject(error);
  }
);

// --- Project & common API helpers ---
export const fetchProjectData = async (userId = null) => {
  try {
    // Resolve user id from argument or storage
    let resolvedUserId = userId || readTenantIdFromStorage();
    const params = resolvedUserId ? { userId: resolvedUserId } : {};

    // Use the backend's existing projects endpoint
    const res = await api.get("/api/projects", { params });
    const data = res.data;

    const arr = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : (data ? [data] : []);

    // Normalize backend field names to the frontend shape
    return arr.map((item) => ({
      ...item,
      ProjectName: item.project_name || item.ProjectName || item.name || "",
      // ownership may be provided as client_name, project_email, owner, or ownership
      ownership: item.client_name || item.project_email || item.owner || item.owner_email || item.owner || item.ownership || "",
      department: item.department || item.dept || "",
    }));
  } catch (err) {
    console.error("fetchProjectData error:", err.response?.data || err.message || err);
    return [];
  }
};

// --- Profile / Widgets data ---
export const fetchProfileData = async (userId = null) => {
  try {
    let resolvedUserId = userId;
    if (!resolvedUserId) resolvedUserId = readTenantIdFromStorage();
    if (!resolvedUserId) {
      console.error('fetchProfileData: no user id available in arguments or storage');
      return [];
    }
    const res = await api.get('/api/widgets-data', { params: { user_id: resolvedUserId } });
    const data = res.data;
    if (!Array.isArray(data)) return data;
    return data;
  } catch (err) {
    console.error("fetchProfileData error:", err.response?.data || err.message || err);
    return [];
  }
};

export const fetchProjectDetailsById = async (id) => {
  if (!id) throw new Error("Project id is required");
  try {
    const res = await api.get(`/api/Edit-Project-data/${encodeURIComponent(String(id))}`);
    return res.data;
  } catch (err) {
    const status = err.response?.status;
    if (status === 404) {
      // Try the newer details endpoint as a fallback
      try {
        const alt = await api.get(`/api/projects/details/${encodeURIComponent(String(id))}`);
        return alt.data;
      } catch (e2) {
        const msg2 = e2.response?.data?.message || e2.message || "Failed to fetch project details from alternate endpoint";
        console.error(`fetchProjectDetailsById(${id}) alternate failed:`, msg2);
        throw new Error(msg2);
      }
    }
    const message = err.response?.data?.message || err.message || "Failed to fetch project details";
    console.error(`fetchProjectDetailsById(${id}) failed:`, message);
    throw new Error(message);
  }
};

// --- Legacy edit-project fetch (used by ProjectEdit.jsx) ---
export async function EditprojectDatat(id) {
  if (!id) throw new Error("No Project ID provided to fetchProjectData");
  try {
    const res = await api.get(`/api/Edit-Project-data/${encodeURIComponent(String(id))}`);
    const data = res.data;
    if (!data) throw new Error("No data returned from server for project");

    const mappedData = {
      id: data.id,
      name: data.project_name || data.name || "",
      description: data.description || "",
      status: data.status || data.completion || "",
      progress: data.completion ? Number(data.completion) : 0,
      startDate: data.start_date ? new Date(data.start_date).toISOString().split("T")[0] : "",
      dueDate: data.due_date ? new Date(data.due_date).toISOString().split("T")[0] : "",
      budget: data.budget ?? "",
      spent: data.spent ?? "",
      milestones: (data.milestones || []).map((m) => ({
        id: m.id ?? m.milestone_id,
        name: m.milestone_name || m.name || "",
        status: m.status || "",
        completed_date: m.completed_date ? new Date(m.completed_date).toISOString().split("T")[0] : "",
      })),
    };

    return mappedData;
  } catch (error) {
    console.error("EditprojectDatat failed:", error.response?.data || error.message || error);
    throw error;
  }
}

// --- Profile detail helpers ---
export const fetchProfileDetails = async (id) => {
  if (!id) throw new Error("No ID provided to fetchProfileDetails");
  try {
    const res = await api.get(`/api/edit-profile-data/${encodeURIComponent(String(id))}`);
    return res.data;
  } catch (err) {
    console.error("fetchProfileDetails failed:", err.response?.data || err.message || err);
    throw new Error(err.response?.data?.message || err.message || "Failed to fetch profile details");
  }
};

export const updateProfileDetails = async (projectId, formData) => {
  if (!projectId) throw new Error("Project ID required for updateProfileDetails");
  try {
    const res = await api.put(`/api/profile-updated/${encodeURIComponent(String(projectId))}`, formData);
    return res.data;
  } catch (err) {
    console.error("updateProfileDetails failed:", err.response?.data || err.message || err);
    throw new Error(err.response?.data?.message || err.message || "Failed to update profile details");
  }
};

export const addProjectData = async (projectData) => {
  try {
    const res = await api.post("/api/projects", projectData);
    return res.data;
  } catch (err) {
    const message = err.response?.data?.error || err.message || "Failed to add project";
    console.error("addProjectData failed:", message);
    throw new Error(message);
  }
};

export const updateProject = async (id, payload) => {
  if (!id) throw new Error("Project id required for update");
  try {
    try {
      const res = await api.put(`/api/projects/${encodeURIComponent(String(id))}`, payload);
      return res.data;
    } catch (e) {
      const res = await api.put(`/api/project/${encodeURIComponent(String(id))}`, payload);
      return res.data;
    }
  } catch (err) {
    const message = err.response?.data?.error || err.message || "Failed to update project";
    console.error("updateProject failed:", message);
    throw new Error(message);
  }
};

export const deleteProjectById = async (id) => {
  if (!id) throw new Error("Project id required for delete");
  try {
    try {
      const res = await api.delete(`/api/projects/${encodeURIComponent(String(id))}`);
      return res.data;
    } catch (e) {
      const res = await api.delete(`/api/project-delete/${encodeURIComponent(String(id))}`);
      return res.data;
    }
  } catch (err) {
    const message = err.response?.data?.error || err.message || "Failed to delete project";
    console.error("deleteProjectById failed:", message);
    throw new Error(message);
  }
};

// --- Project update used by ProjectEdit.jsx ---
export const UpdateProjectData = async (projectId, projectData, milestones = []) => {
  if (!projectId) throw new Error("Project id required");
  try {
    const payload = {
      project: projectData,
      milestones: milestones,
    };
    const res = await api.put(`/api/project/${encodeURIComponent(String(projectId))}`, payload, {
      headers: getAuthHeaders(),
    });
    return res.data;
  } catch (err) {
    console.error("UpdateProjectData failed:", err.response?.data || err.message || err);
    throw new Error(err.response?.data?.error || err.message || "Failed to update project");
  }
};

// --- Auth API helpers ---
export const fetchProject = async (userId = null) => {
  try {
    const resolvedUserId = userId || readTenantIdFromStorage();
    if (!resolvedUserId) return [];
    const res = await api.get(`/api/projects/${resolvedUserId}`);
    const data = res.data;

    const arr = Array.isArray(data) ? data : [];
    return arr.map((item, idx) => ({
      id: item.id || item.ID || idx + 1,
      srNumber: item.sr_number || idx + 1,
      ProjectName: item.project_name || "N/A",
      ownership: item.client_name || item.project_email || item.owner || item.ownership || "N/A",
      department: item.department || item.dept || "Unassigned",
      status: item.status || "Pending",
      startDate: item.start_date || "",
      endDate: item.due_date || item.end_date || "",
      dependency: item.dependency || "",
      remarks: item.remarks || "",
      earlyBy: item.early_by || "",
      delayedBy: item.delayed_by || "",
      responsible: item.responsible || "",
    }));
  } catch (err) {
    console.error("fetchProject error:", err);
    return [];
  }
};

// Fetch projects for a CLIENT user, filtered by their email (project_email field)
export const fetchProjectsByEmail = async (email) => {
  if (!email) return [];
  try {
    // Try a dedicated by-email endpoint first (older deployments)
    try {
      const res = await api.get(`/api/projects/by-email/${encodeURIComponent(email.toLowerCase().trim())}`);
      const data = res.data;
      const arr = Array.isArray(data) ? data : [];
      return arr.map((item, idx) => ({
        id: item.id || item.ID || idx + 1,
        srNumber: item.sr_number || idx + 1,
        ProjectName: item.project_name || "N/A",
        ownership: item.client_name || item.project_email || item.owner || item.ownership || "N/A",
        department: item.department || item.dept || "Unassigned",
        status: item.status || "Pending",
        startDate: item.start_date || "",
        endDate: item.due_date || item.end_date || "",
        dependency: item.dependency || "",
        remarks: item.remarks || "",
        earlyBy: item.early_by || "",
        delayedBy: item.delayed_by || "",
        responsible: item.responsible || "",
      }));
    } catch (e) {
      // If the by-email route is not present, fall back to the role-aware /api/projects
      console.warn('/api/projects/by-email not available, falling back to /api/projects', e?.response?.status);
      const res = await api.get('/api/projects');
      const data = res.data;
      const arr = Array.isArray(data) ? data : [];
      // Backend /api/projects filters by Authorization token when present, so ensure token exists
      return arr.map((item, idx) => ({
        id: item.id || item.ID || idx + 1,
        srNumber: item.sr_number || idx + 1,
        ProjectName: item.project_name || "N/A",
        ownership: item.client_name || item.project_email || item.owner || item.ownership || "N/A",
        department: item.department || item.dept || "Unassigned",
        status: item.status || "Pending",
        startDate: item.start_date || "",
        endDate: item.due_date || item.end_date || "",
        dependency: item.dependency || "",
        remarks: item.remarks || "",
        earlyBy: item.early_by || "",
        delayedBy: item.delayed_by || "",
        responsible: item.responsible || "",
      }));
    }
  } catch (err) {
    console.error("fetchProjectsByEmail error:", err);
    return [];
  }
};

// --- Milestone APIs (used by Profile.jsx) ---
export const createMilestone = async (milestoneData) => {
  try {
    const res = await api.post("/api/milestones", milestoneData);
    return res.data;
  } catch (err) {
    console.error("createMilestone failed:", err.response?.data || err.message || err);
    throw new Error(err.response?.data?.message || err.response?.data?.error || err.message || "Failed to create milestone");
  }
};

export const fetchMilestoneHistory = async (employeesId) => {
  if (!employeesId) return [];
  try {
    const res = await api.get(`/api/milestones/history/${encodeURIComponent(String(employeesId))}`);
    return res.data?.data ?? res.data ?? [];
  } catch (err) {
    console.error("fetchMilestoneHistory failed:", err.response?.data || err.message || err);
    return [];
  }
};

export const updateMilestone = async (id, milestoneData) => {
  if (!id) throw new Error("Milestone id required");
  try {
    const res = await api.put(`/api/milestones/${encodeURIComponent(String(id))}`, milestoneData);
    return res.data;
  } catch (err) {
    console.error("updateMilestone failed:", err.response?.data || err.message || err);
    throw new Error(err.response?.data?.message || err.message || "Failed to update milestone");
  }
};

export const deleteMilestone = async (id) => {
  if (!id) throw new Error("Milestone id required");
  try {
    const res = await api.patch(`/api/milestones/${encodeURIComponent(String(id))}/archive`, {});
    return res.data;
  } catch (err) {
    console.error("deleteMilestone failed:", err.response?.data || err.message || err);
    throw new Error(err.response?.data?.message || err.message || "Failed to delete milestone");
  }
};

// Small convenience wrapper used across the app
export const getToken = readTokenFromStorage;

// --- Auth helpers ---
export const signupUser = async (email, password, role) => {
  try {
    const resp = await fetch(`${API_URL}/api/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, role }),
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.ok) {
      return { success: true, data };
    }
    return { success: false, error: data.error || data.message || "Signup failed" };
  } catch (err) {
    console.error("signupUser error:", err);
    return { success: false, error: err.message || "Network error" };
  }
};

export const loginUser = async (email, password, login_id) => {
  try {
    const resp = await fetch(`${API_URL}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, login_id }),
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.ok) {
      if (data.token) saveTokensToStorage({ token: data.token, refreshToken: data.refreshToken ?? null, persist: true });
      return { success: true, data };
    }
    return { success: false, error: data.error || data.message || "Login failed" };
  } catch (err) {
    console.error("loginUser error:", err);
    return { success: false, error: err.message || "Network error" };
  }
};

// --- Invoice / Payment APIs (used by Payments.jsx) ---
export const createInvoice = async (invoiceData) => {
  const token = readTokenFromStorage();
  try {
    return await fetch(`${API_URL}/api/invoices-payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(invoiceData),
    });
  } catch (err) {
    console.error("createInvoice failed:", err);
    throw err;
  }
};

export const getUserInvoices = async () => {
  try {
    const res = await api.get("/api/invoices-fetch");
    return res.data;
  } catch (err) {
    console.error("getUserInvoices failed:", err.response?.data || err.message || err);
    return [];
  }
};

export const getInvoiceById = async (payId) => {
  if (!payId) throw new Error("Invoice id required");
  try {
    const token = readTokenFromStorage();
    const res = await fetch(`${API_URL}/api/invoice-edit/${encodeURIComponent(String(payId))}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) {
      const text = await res.text();
      let parsed = {};
      try { parsed = JSON.parse(text); } catch (e) { parsed.message = text; }
      throw new Error(parsed.message || `Request failed (${res.status})`);
    }
    const data = await res.json().catch(() => null);
    return data;
  } catch (err) {
    console.error("getInvoiceById failed:", err);
    throw err;
  }
};

export const updateInvoiceData = async (payId, updatedData) => {
  if (!payId) throw new Error("Invoice id required");
  const token = readTokenFromStorage();
  try {
    const res = await fetch(`${API_URL}/api/invoice-update/${encodeURIComponent(String(payId))}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(updatedData),
    });

    const text = await res.text();
    let result;
    try { result = text ? JSON.parse(text) : {}; } catch (e) { result = { message: text }; }
    if (!res.ok) {
      throw new Error(result?.message || `Request failed (${res.status})`);
    }
    return result;
  } catch (err) {
    console.error("updateInvoiceData failed:", err);
    throw err;
  }
};

export default api;

// --- Deliverable APIs (used by Deliverables pages) ---
export const fetchdeliverablData = async () => {
  try {
    const res = await api.get("/api/deliverable-data");
    const data = res.data;
    if (!Array.isArray(data)) return Array.isArray(data?.data) ? data.data : (data ? [data] : []);
    return data;
  } catch (err) {
    console.error("fetchdeliverablData failed:", err.response?.data || err.message || err);
    return [];
  }
};

export const fetchdeliverabledata = async (deliverableId) => {
  if (!deliverableId) return [];
  try {
    const res = await api.get(`/api/deliverable-view`, { params: { id: deliverableId } });
    const data = res.data;
    if (!data) return [];
    return data;
  } catch (err) {
    console.error("fetchdeliverabledata failed:", err.response?.data || err.message || err);
    return [];
  }
};

export const updateDeliverable = async (id, payload) => {
  if (!id) throw new Error("Deliverable id required");
  try {
    const res = await api.put(`/api/deliverable-updated/${encodeURIComponent(String(id))}`, payload);
    return res.data;
  } catch (err) {
    console.error("updateDeliverable failed:", err.response?.data || err.message || err);
    const message = err.response?.data?.error || err.message || "Failed to update deliverable";
    throw new Error(message);
  }
};

// --- Employee / Profile multipart helper ---
export const AddDataemployees = async (apiPayload) => {
  try {
    const token = readTokenFromStorage();
    const res = await axios.post(`${API_URL}/api/setup-profile`, apiPayload, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      withCredentials: true,
    });
    return res.data;
  } catch (error) {
    console.error("AddDataemployees failed:", error.response?.data || error.message || error);
    throw new Error(error.response?.data?.error || error.message || "Failed to add employees");
  }
};

// --- Renewals helpers (used by Renewals.jsx) ---
export const RenwalsDelete = async (id) => {
  if (!id) throw new Error("Renewal id required");
  try {
    const res = await api.delete(`/api/renewal-delete/${encodeURIComponent(String(id))}`);
    return res.status === 200 || res.status === 204 || (res.data && res.data.success) ? true : res.data;
  } catch (err) {
    console.error("RenwalsDelete failed:", err.response?.data || err.message || err);
    throw new Error(err.response?.data?.message || err.message || "Failed to delete renewal");
  }
};

// --- Renewals: fetch, add, update ---
export const fetchrenewalsdata = async () => {
  try {
    const res = await api.get("/api/renewals-data");
    const data = res.data;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.data)) return data.data;
    return data ? [data] : [];
  } catch (err) {
    console.error("fetchrenewalsdata failed:", err.response?.data || err.message || err);
    return [];
  }
};

export const addRenewal = async (newRenewalData) => {
  try {
    const payload = {
      service: newRenewalData.service,
      provider: newRenewalData.provider,
      domain: newRenewalData.domain,
      purchaseDate: newRenewalData.purchaseDate || newRenewalData.purchase_date,
      renewalDate: newRenewalData.renewalDate || newRenewalData.renewal_date,
      cost: Number(newRenewalData.cost) || 0,
      autoRenew: newRenewalData.autoRenew ?? newRenewalData.auto_renew ?? false,
      iconType: newRenewalData.iconType || newRenewalData.icon || null,
      project_email: newRenewalData.project_email || newRenewalData.email || null,
    };

    const res = await api.post("/api/renewals", payload);
    return res.data;
  } catch (err) {
    console.error("addRenewal failed:", err.response?.data || err.message || err);
    throw new Error(err.response?.data?.message || err.message || "Failed to add renewal");
  }
};

export const updateRenewaldata = async (id, formData) => {
  if (!id) throw new Error("Renewal id required");
  try {
    const payload = {
      service: formData.service,
      provider: formData.provider,
      domain: formData.domain,
      purchase_date: formData.purchase_date || formData.purchaseDate,
      renewal_date: formData.renewal_date || formData.renewalDate,
      cost: Number(formData.cost) || 0,
      autoRenew: formData.autoRenew ?? formData.auto_renew ?? false,
      daysuntilrenewal: formData.daysuntilrenewal ?? 0,
      icon: formData.icon || formData.iconType || formData.icon_type || null,
    };
    const res = await api.put(`/api/renewals-updated/${encodeURIComponent(String(id))}`, payload);
    return res.data;
  } catch (err) {
    console.error("updateRenewaldata failed:", err.response?.data || err.message || err);
    throw new Error(err.response?.data?.message || err.message || "Failed to update renewal");
  }
};


//add the project data to the backend
export const addProject = async (projectData) => {
  try {
    const res = await api.post("/api/projects-add", projectData);
    return res.data;
  } catch (err) {
    const message = err.response?.data?.error || err.response?.data?.message || err.message || "Failed to add project";
    console.error("API Error [addProjectData]:", message);
    throw new Error(message);
  }
};


//update the project data in the backend
export const updatedata = async (projectId, projectData) => {
  if (!projectId) throw new Error("Project id required for update");
  try {
    const projectPayload = {
      name: projectData.project_name ?? projectData.ProjectName ?? projectData.name ?? "",
      startDate: projectData.start_date ?? projectData.startDate ?? null,
      progress:
        projectData.progress ?? projectData.completion ?? projectData.completion_percentage ?? null,
      status: projectData.status ?? projectData.state ?? projectData.project_status ?? "start",
      dueDate: projectData.due_date ?? projectData.endDate ?? projectData.dueDate ?? null,
      description: projectData.remarks ?? projectData.description ?? null,
    };

    const payload = {
      project: projectPayload,
      milestones: projectData.milestones || [],
    };

    const res = await api.put(`/api/project/${encodeURIComponent(String(projectId))}`, payload, {
      headers: getAuthHeaders(),
    });

    return res.data;
  } catch (err) {
    const message = err.response?.data?.error || err.response?.data?.message || err.message || "Failed to update project";
    console.error("API Error [updateProjectData]:", message);
    throw new Error(message);
  }
};


///delete the profile data in the backend
export const deleteprojectdata = async (id) => {
  if (!id) throw new Error("Profile id required for delete");
  try {
    const res = await api.delete(`/api/projects-delete/${encodeURIComponent(String(id))}`);
    return res.data;
  } catch (err) {
    if (err.response?.status === 404) {
      try {
        const res2 = await api.delete(`/api/project-delete/${encodeURIComponent(String(id))}`);
        return res2.data;
      } catch (err2) {
        const message2 = err2.response?.data?.error || err2.response?.data?.message || err2.message || "Failed to delete project";
        console.error("API Error [deleteProjectById fallback]:", message2);
        throw new Error(message2);
      }
    }
    const message = err.response?.data?.error || err.response?.data?.message || err.message || "Failed to delete project";
    console.error("API Error [deleteProjectById]:", message);
    throw new Error(message);
  }
};


export const addtaskdata = async (taskData) => {
  try {
    const res = await api.post("/api/add-tasks", taskData);
    return res.data;
  } catch (err) {
    const message = err.response?.data?.error || "Failed to add task";
    throw new Error(message);
  }
};


export const fetchtaskdata = async (projectId) => {
  if (!projectId) {
    console.warn("fetchtaskdata called without an ID");
    return null;
  }
  try {
    const res = await api.get(`/api/projects-task/${projectId}/tasks`);
    return res.data;
  } catch (err) {
    console.error("API Error:", err.response?.status, err.response?.data);
    throw err;
  }
};





