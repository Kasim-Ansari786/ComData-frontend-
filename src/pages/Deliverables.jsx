import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Image as ImageIcon,
  Video,
  Download,
  CheckCircle2,
  Clock,
  XCircle,
  Edit,
  Trash2,
  Eye,
  Palette,
  Loader2,
  ChevronLeft, // Added for pagination
  ChevronRight, // Added for pagination
  ListCollapse, // New icon for 'All Files'
} from "lucide-react";

// Assuming this function correctly fetches the array of objects
import { fetchdeliverablData } from "../../api"; // Make sure the path is correct

const toast = (config) => {
  console.error(`Toast: ${config.title} - ${config.description}`);
};
const PRIMARY_COLOR = "blue-600";

const RECORDS_PER_PAGE = 8;

/**
 * Helper Functions (No changes needed)
 */

const getCategoryIcon = (category) => {
  switch (category) {
    case "photos":
      return <ImageIcon className="h-4 w-4 text-primary" />;
    case "videos":
      return <Video className="h-4 w-4 text-primary" />;
    case "designs":
      return <Palette className="h-4 w-4 text-primary" />;
    case "documents":
      return <FileText className="h-4 w-4 text-primary" />;
    default:
      return <FileText className="h-4 w-4 text-primary" />;
  }
};

// Status icons
const getStatusIcon = (status) => {
  switch (status) {
    case "Approved":
      return <CheckCircle2 className="h-4 w-4 text-green-500" />;
    case "Pending Review":
      return <Clock className="h-4 w-4 text-yellow-500" />;
    case "Revision Required":
      return <XCircle className="h-4 w-4 text-red-500" />;
    default:
      return null;
  }
};

// Status badge style
const getStatusBadge = (status) => {
  let color = "";
  if (status === "Approved") color = "bg-green-100 text-green-700";
  else if (status === "Pending Review") color = "bg-yellow-100 text-yellow-700";
  else if (status === "Revision Required") color = "bg-red-100 text-red-700";
  return (
    <span className={`px-1.5 py-0.5 rounded-md text-xs font-medium ${color}`}>
      {status}
    </span>
  );
};

/**
 * Main Component
 */
export default function Deliverables() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("all");
  const [deliverables, setDeliverables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- PAGINATION STATE ---
  const [currentPage, setCurrentPage] = useState(1);
  // ------------------------

  // Define categories array (now includes icons for the tabs)
  const categories = [
    { value: "all", label: "All Files", icon: ListCollapse },
    { value: "photos", label: "Photos", icon: ImageIcon },
    { value: "videos", label: "Videos", icon: Video },
    { value: "designs", label: "Designs", icon: Palette },
    { value: "documents", label: "Documents", icon: FileText },
  ];

  // Use useCallback for fetchDeliverablesData to prevent issues with useEffect dependency
  const fetchDeliverablesData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch data
      const data = await fetchdeliverablData();

      // 2. Map data to the desired format
      // MAPPING LOGIC NOW RELIES ON SNAKE_CASE: project_name, milestone_name, due_date, storage_type, storage_link
      const mappedData = data.map((item, index) => ({
        // The id from the server is crucial for correct keying and deletion
        id: item.id || index + 1, 
        name_project: item.project_name || "N/A",      // CORRECTED: using item.project_name
        milestone_name: item.milestone_name || "N/A",  // CORRECTED: using item.milestone_name
        due_date: item.due_date
          ? new Date(item.due_date).toLocaleDateString("en-US", { // CORRECTED: using item.due_date
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : "N/A",
        // These fields are now correctly populated because the SQL query aliases them
        status: item.status || "Pending Review", 
        type: item.type || "File", 
        category: item.category || "documents", 
        storageType: item.storage_type || "Cloud", // CORRECTED: using item.storage_type
        storageLink: item.storage_link || "#",     // CORRECTED: using item.storage_link
      }));

      // 3. Set state
      setDeliverables(mappedData);
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Failed to fetch deliverable data.");
      toast({
        title: "Error",
        description: "Failed to load deliverables. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDeliverablesData();
  }, [fetchDeliverablesData]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  const filterDeliverables = (category) => {
    if (category === "all") return deliverables;
    return deliverables.filter((d) => d.category === category);
  };

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this deliverable?")) {
      console.log("Simulating deletion for deliverable:", id);
      setDeliverables((prev) => prev.filter((d) => d.id !== id)); 
    }
  };

  // --- STATS CALCULATION ---
  const totalFiles = deliverables.length;
  const approvedFiles = deliverables.filter(
    (d) => d.status === "Approved"
  ).length;
  const pendingFiles = deliverables.filter(
    (d) => d.status === "Pending Review"
  ).length;
  const revisionFiles = deliverables.filter(
    (d) => d.status === "Revision Required"
  ).length;

  // --- PAGINATION & FILTERING ---
  const dataFilteredByTab = filterDeliverables(activeTab);

  const totalPages = Math.ceil(dataFilteredByTab.length / RECORDS_PER_PAGE);
  const startIndex = (currentPage - 1) * RECORDS_PER_PAGE;
  const endIndex = startIndex + RECORDS_PER_PAGE;

  const filteredData = dataFilteredByTab.slice(startIndex, endIndex);

  const goToPage = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };
  // -------------------------------

  return (
    <div className="space-y-8 p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div>
        <h1 className={`text-3xl font-bold mb-2 text-${PRIMARY_COLOR}`}>
          Deliverables
        </h1>
        <p className="text-gray-500">
          Access all your project files and track approval status
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="p-4 border rounded-lg shadow-sm bg-white hover:shadow-lg transition-shadow">
          <p className="text-sm text-gray-500 mb-1">Total Files</p>
          <div className="flex justify-between items-center">
            <p className="text-3xl font-bold">{totalFiles}</p>
            <FileText className={`h-8 w-8 text-${PRIMARY_COLOR}`} />
          </div>
        </div>

        <div className="p-4 border rounded-lg shadow-sm bg-white hover:shadow-lg transition-shadow">
          <p className="text-sm text-gray-500 mb-1">Approved</p>
          <div className="flex justify-between items-center">
            <p className="text-3xl font-bold text-green-600">{approvedFiles}</p>
            <CheckCircle2 className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <div className="p-4 border rounded-lg shadow-sm bg-white hover:shadow-lg transition-shadow">
          <p className="text-sm text-gray-500 mb-1">Pending</p>
          <div className="flex justify-between items-center">
            <p className="text-3xl font-bold text-yellow-500">{pendingFiles}</p>
            <Clock className="h-8 w-8 text-yellow-500" />
          </div>
        </div>

        <div className="p-4 border rounded-lg shadow-sm bg-white hover:shadow-lg transition-shadow">
          <p className="text-sm text-gray-500 mb-1">Revisions</p>
          <div className="flex justify-between items-center">
            <p className="text-3xl font-bold text-red-500">{revisionFiles}</p>
            <XCircle className="h-8 w-8 text-red-500" />
          </div>
        </div>
      </div>

      {/* Tabs and Table Container */}
      <div className="border rounded-lg shadow-xl bg-white">
        {/* Tabs (Category Filter) */}
        <div className="border-b flex gap-4 p-3 overflow-x-auto">
          {categories.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.value}
                onClick={() => setActiveTab(c.value)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                  activeTab === c.value
                    ? `bg-${PRIMARY_COLOR} text-white shadow-md` 
                    : `text-gray-600 hover:bg-gray-100`
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    activeTab === c.value ? "text-white" : `text-${PRIMARY_COLOR}` 
                  }`}
                />
                {c.label}
              </button>
            );
          })}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className={`p-4 flex justify-center items-center text-${PRIMARY_COLOR}`}>
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Loading deliverables...</span>
            </div>
          ) : error ? (
            <div className="p-4 text-red-500 font-medium">{error}</div>
          ) : filteredData.length === 0 ? (
            <div className="p-4 text-gray-500">
              No deliverables found for this category or page.
            </div>
          ) : (
            <table className="min-w-full text-xs divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 text-left font-semibold text-gray-700 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="p-3 text-left font-semibold text-gray-700 uppercase tracking-wider">
                    Project Name
                  </th>
                  <th className="p-3 text-left font-semibold text-gray-700 uppercase tracking-wider">
                    Milestone
                  </th>
                  <th className="p-3 text-left font-semibold text-gray-700 uppercase tracking-wider">
                    Due Date
                  </th>
                  <th className="p-3 text-left font-semibold text-gray-700 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="p-3 text-left font-semibold text-gray-700 uppercase tracking-wider">
                    Storage
                  </th>
                  <th className="p-3 text-left font-semibold text-gray-700 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="p-3 text-right font-semibold text-gray-700 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredData.map((d) => (
                  <tr key={d.id} className="hover:bg-blue-50/50 transition-colors">
                    <td className="p-3 flex items-center gap-2">
                      <div className={`h-6 w-6 bg-blue-100 rounded-lg flex items-center justify-center`}>
                        {getCategoryIcon(d.category)}
                      </div>
                      <span className="capitalize font-medium text-gray-800">
                        {d.category}
                      </span>
                    </td>
                    <td className="p-3 text-gray-700">{d.name_project}</td>
                    <td className="p-3 text-gray-700">{d.milestone_name}</td>
                    <td className="p-3 text-gray-700">{d.due_date}</td>
                    <td className="p-3">
                      <span className="px-1.5 py-0.5 rounded-full text-xs bg-gray-200 text-gray-800 font-medium">
                        {d.type}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="px-1.5 py-0.5 rounded-full text-xs border border-gray-400 bg-white text-gray-700 font-medium">
                        {d.storageType}
                      </span>
                    </td>
                    <td className="p-3 flex items-center gap-1">
                      {getStatusIcon(d.status)}
                      {getStatusBadge(d.status)}
                    </td>
                    <td className="p-3 text-right flex justify-end gap-1">
                      <button
                        className="p-1 border rounded-md text-gray-600 hover:bg-blue-100 hover:text-blue-700 transition-colors"
                        onClick={() => window.open(d.storageLink, "_blank")}
                        title="Download/Open Link"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        className="p-1 border rounded-md text-gray-600 hover:bg-blue-100 hover:text-blue-700 transition-colors"
                        onClick={() => navigate(`/deliverables/view/${d.id}`)}
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        className="p-1 border rounded-md text-gray-600 hover:bg-blue-100 hover:text-blue-700 transition-colors"
                        onClick={() => navigate(`/deliverables/edit/${d.id}`)}
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        className="p-1 border rounded-md text-red-600 hover:bg-red-100 transition-colors"
                        onClick={() => handleDelete(d.id)}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        
        {/* --- PAGINATION CONTROLS --- */}
        {!loading && !error && dataFilteredByTab.length > RECORDS_PER_PAGE && (
          <div className="flex justify-between items-center p-3 border-t border-gray-200">
            <p className="text-sm text-gray-600">
              Showing {startIndex + 1} to {Math.min(endIndex, dataFilteredByTab.length)} of {dataFilteredByTab.length} records
            </p>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                className={`p-2 border rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed text-${PRIMARY_COLOR} hover:bg-gray-100`}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm font-medium text-gray-800">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`p-2 border rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed text-${PRIMARY_COLOR} hover:bg-gray-100`}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}