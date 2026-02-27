"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Trash2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import "react-datepicker/dist/react-datepicker.css";
import DatePicker from "react-datepicker";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"; // Added this
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Edit,
  Mail,
  Phone,
  MapPin,
  Save,
  Building,
  Calendar,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Eye, // Added this
} from "lucide-react";
import {
  fetchProfileData,
  createMilestone,
  fetchMilestoneHistory,
  updateMilestone,
  deleteMilestone,
} from "../../api";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";


const emptyRecord = {
  id: 0,
  name: "",
  status: "In Progress",
  startDate: "",
  completion: 0,
};

export default function Profile() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const BASE_URL = "http://localhost:5000";

  // Existing States
  const [clientData, setClientData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedClient, setSelectedClient] = useState(null);
  const [open, setOpen] = useState(false);
  const [clientForNewRecord, setClientForNewRecord] = useState(null);
  const [isViewRecordOpen, setIsViewRecordOpen] = useState(false);
  const [isEditRecordOpen, setIsEditRecordOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [editRecord, setEditRecord] = useState(null);
  const [isAddRecordOpen, setIsAddRecordOpen] = useState(false);
  const [projectHistory, setProjectHistory] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 8;
  const [newRecord, setNewRecord] = useState({
    name: "",
    description: "",
    status: "In Progress",
    startDate: "",
    completion: 0,
  });

  const fetchProfilemanage = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await fetchProfileData();

      const mappedData = data.map((client) => ({
        id: client.id,
        name: client.name,
        email: client.email,
        phone: client.phone,
        location: client.location,
        company: client.company,
        joined_date: client.joined_date,
        status: client.status,
        total_projects: client.total_projects || 0,
        completed_projects: client.completed_projects || 0,
        active_projects: client.active_projects || 0,
        total_spent: client.total_spent || "$0",
        image: client.image
          ? `${BASE_URL}/uploads/${client.image}`
          : `https://ui-avatars.com/api/?name=${encodeURIComponent(
              client.name,
            )}&background=random&color=fff`,
        video: client.video ? `${BASE_URL}/uploads/${client.video}` : null,
      }));

      setClientData(mappedData);
    } catch (err) {
      console.error("Error fetching profile data:", err);
      setError("Failed to fetch client data.");
      toast({
        title: "Error",
        description: "Failed to load clients. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfilemanage();
  }, []);

  const handleAddRecord = async () => {
    try {
      if (!clientForNewRecord?.id) {
        toast({
          title: "Error",
          description: "No client selected for this record.",
          variant: "destructive",
        });
        return;
      }

      const milestoneData = {
        milestone_name: newRecord.name,
        description: newRecord.description,
        status: newRecord.status || "In Progress",
        start_date:
          newRecord.startDate || new Date().toISOString().split("T")[0],
        employees_id: clientForNewRecord.id,
        completion_percentage: parseInt(newRecord.completion) || 0,
      };
      await createMilestone(milestoneData);
      toast({
        title: "Success",
        description: `Milestone added for ${clientForNewRecord.name}`,
      });
      setIsAddRecordOpen(false);
      setClientForNewRecord(null);
      setNewRecord({
        name: "",
        description: "",
        status: "In Progress",
        startDate: "",
        completion: 0,
      });

      if (typeof fetchProfilemanage === "function") {
        fetchProfilemanage();
      }
    } catch (err) {
      toast({
        title: "Submission Failed",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const handleSaveRecord = async () => {
    if (!editRecord || !editRecord.id) {
      toast({
        title: "Error",
        description: "Invalid record data",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const milestoneData = {
        milestone_name: editRecord.milestone_name,
        status: editRecord.status,
        start_date: editRecord.start_date,
        completion_percentage: editRecord.completion_percentage,
      };
      const result = await updateMilestone(editRecord.id, milestoneData);

      if (result.success) {
        setProjectHistory((prev) =>
          prev.map((item) =>
            item.id === editRecord.id ? result.milestone : item,
          ),
        );
        setIsEditRecordOpen(false);
        toast({
          title: "Success",
          description: "Project record updated successfully!",
        });
      }
    } catch (error) {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditDetails = (client) => {
    if (!isAdmin) return;
    const userId = client?.id;
    if (userId) {
      navigate(`/edit-profile/${userId}`, { state: { clientData: client } });
    } else {
      alert("Error: Could not find client ID to edit profile.");
    }
  };

  const handleAddDetails = () => {
    if (!isAdmin) return;
    navigate("/add-profile", { state: { client: null } });
  };

  const handleDelete = (id) => {
    if (!isAdmin) return;
    if (window.confirm("Are you sure you want to delete this client?")) {
      setClientData((prevData) =>
        prevData.filter((client) => client.id !== id),
      );
      toast({
        title: "Client Deleted (Frontend Only)",
        description: "Deletion logic needs to be implemented in the API.",
      });
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return "N/A";
    return isoString.substring(0, 10);
  };

  const getStatusClass = (status) => {
    switch (status?.toLowerCase()) {
      case "active":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "inactive":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const handleViewDetails = async (client) => {
    setSelectedClient(client);
    setOpen(true);
    if (!client || !client.id) {
      toast({
        title: "Error",
        description: "Invalid client data",
        variant: "destructive",
      });
      return;
    }

    setSelectedClient(client);
    setIsLoading(true);
    try {
      const historyData = await fetchMilestoneHistory(client.id);
      setProjectHistory(historyData || []);
      setOpen(true); 
    } catch (err) {
      console.error("View Error:", err);
      toast({
        title: "Error",
        description: "Failed to fetch history record.",
        variant: "destructive",
      });
      setProjectHistory([]);
      setOpen(true);
    } finally {
      setIsLoading(false);
    }
  };
  const handleViewRecord = (record) => {
    setSelectedRecord(record);
    setIsViewRecordOpen(true);
  };

  const handleEditRecordOpen = (record) => {
    setEditRecord({ ...record });
    setIsEditRecordOpen(true);
  };

  const clientDetail = selectedClient
    ? clientData.find((c) => c.id === selectedClient.id) || selectedClient
    : null;

  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = clientData.slice(
    indexOfFirstRecord,
    indexOfLastRecord,
  );
  const totalPages = Math.ceil(clientData.length / recordsPerPage);

  const handlePrevPage = () => setCurrentPage((prev) => Math.max(prev - 1, 1));
  const handleNextPage = () =>
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));

  const handleDeleteRecord = async (id) => {
    if (!id) {
      console.error("Delete Error: No ID provided");
      return;
    }
    const isConfirmed = window.confirm(
      "Are you sure you want to delete this record? This action cannot be undone.",
    );

    if (!isConfirmed) return;

    try {
      const result = await deleteMilestone(id);
      if (result.success) {
        setProjectHistory((prev) => prev.filter((r) => r.id !== id));
        setIsViewRecordOpen(false);
        if (typeof setIsEditRecordOpen === "function") {
          setIsEditRecordOpen(false);
        }
        toast({
          title: "Record Deleted",
          description: "The milestone has been successfully removed.",
        });
      }
    } catch (error) {
      console.error("Delete Error Details:", error);
      toast({
        title: "Delete Failed",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-8 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Client Profile</h1>
          <p className="text-muted-foreground">
            Manage your profile information and view account details
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div>
              <CardTitle>Client List</CardTitle>
              <CardDescription>
                Click 'View' to see detailed client information.
              </CardDescription>
            </div>

            {isAdmin && (
              <Button
                variant="default"
                size="sm"
                onClick={handleAddDetails}
                className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Profile
              </Button>
            )}
          </CardHeader>

          <CardContent className="overflow-x-auto">
            <table className="min-w-full border border-gray-200 rounded-lg text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-gray-700">
                    Sr/No
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-gray-700">
                    Image
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-gray-700">
                    Name
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-gray-700">
                    Email
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-gray-700">
                    Phone
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-gray-700">
                    Location
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-gray-700">
                    Company
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-gray-700">
                    Joined Date
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-gray-700">
                    Status
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-gray-700">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan="10" className="text-center py-8">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin inline-block" />
                      Loading client data...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="10" className="text-center py-8 text-red-500">
                      Error: {error}
                    </td>
                  </tr>
                ) : currentRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan="10"
                      className="text-center py-8 text-muted-foreground"
                    >
                      No client data available.
                    </td>
                  </tr>
                ) : (
                  currentRecords.map((client, index) => (
                    <tr key={client.id} className="border-t hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium">
                        {(currentPage - 1) * recordsPerPage + (index + 1)}
                      </td>
                      <td className="px-4 py-2">
                        <img
                          src={client.image}
                          alt={client.name}
                          className="h-10 w-10 rounded-full object-cover border"
                          onError={(e) => {
                            e.target.src = "";
                          }}
                        />
                      </td>
                      <td className="px-4 py-2">{client.name}</td>
                      <td className="px-4 py-2">{client.email}</td>
                      <td className="px-4 py-2">{client.phone}</td>
                      <td className="px-4 py-2">{client.location}</td>
                      <td className="px-4 py-2">{client.company}</td>
                      <td className="px-4 py-2">
                        {formatDate(client.joined_date)}
                      </td>
                      <td className="px-4 py-2">
                        <Badge className={getStatusClass(client.status)}>
                          {client.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2 flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewDetails(client)}
                        >
                          View
                        </Button>
                        {isAdmin && (
                          <>
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handleEditDetails(client)}
                              className="bg-gradient-to-r from-primary to-secondary"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDelete(client.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>

                            <Button
                              className="bg-gradient-to-r from-primary to-secondary"
                              size="sm"
                              onClick={() => {
                                setClientForNewRecord(client); // Store the full client object
                                setIsAddRecordOpen(true); // Open the dialog
                              }}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {clientData.length > recordsPerPage && (
              <div className="flex justify-between items-center mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={handlePrevPage}
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Button>
                <p className="text-sm">
                  Page {currentPage} of {totalPages}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === totalPages}
                  onClick={handleNextPage}
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* View Details Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {clientDetail && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl font-semibold">
                  {clientDetail.name}
                </DialogTitle>
                <DialogDescription>
                  Detailed client overview and project history.
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
                {/* Left Column: Profile Card */}
                <Card className="md:col-span-1">
                  <CardContent className="pt-6 space-y-6">
                    <div className="flex flex-col items-center text-center space-y-4">
                      <Avatar className="h-24 w-24 border-4 border-primary/20">
                        <AvatarImage
                          src={clientDetail.image}
                          alt={clientDetail.name}
                        />
                        <AvatarFallback>
                          {clientDetail.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="text-lg font-bold">
                          {clientDetail.name}
                        </h3>
                        <Badge
                          className={`mt-2 ${getStatusClass(
                            clientDetail.status,
                          )}`}
                        >
                          {clientDetail.status}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-3 pt-4 border-t">
                      <div className="flex items-center gap-3 text-sm">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="truncate">{clientDetail.email}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{clientDetail.phone}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span>{clientDetail.location}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Building className="h-4 w-4 text-muted-foreground" />
                        <span>{clientDetail.company}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>
                          Joined {formatDate(clientDetail.joined_date)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Right Column: Stats & History */}
                <div className="md:col-span-2 space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <StatsCard
                      label="Total Projects"
                      value={clientDetail.total_projects}
                      color="text-primary"
                    />
                    <StatsCard
                      label="Completed"
                      value={clientDetail.completed_projects}
                      color="text-green-600"
                    />
                    {/* <StatsCard
                      label="Active"
                      value={clientDetail.active_projects}
                      color="text-yellow-600"
                    /> */}
                    <StatsCard
                      label="Total Spent"
                      value={clientDetail.total_spent}
                      color="text-blue-600"
                    />
                  </div>

                  {clientDetail.video && (
                    <div className="rounded-lg overflow-hidden border bg-black aspect-video">
                      <video
                        controls
                        src={clientDetail.video}
                        className="w-full h-full"
                      />
                    </div>
                  )}

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between py-4">
                      <CardTitle className="text-base">
                        Project History
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-2">
                      <div className="space-y-2">
                        {projectHistory.length === 0 ? (
                          <p className="text-center py-4 text-sm text-muted-foreground">
                            No records added yet.
                          </p>
                        ) : (
                          projectHistory.map((project) => (
                            <div
                              key={project.id || project.milestone_name}
                              className="flex items-center justify-between p-3 rounded-md border bg-gray-50/50"
                            >
                              {/* Left side: Project Details */}
                              <div className="flex-1">
                                <p className="text-sm font-medium">
                                  {project.milestone_name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {formatDate(project.start_date)}
                                </p>
                              </div>

                              <div className="flex items-center gap-4">
                                <div className="hidden sm:flex flex-col items-end gap-1">
                                  <div className="flex items-center gap-2">
                                    <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-primary rounded-full transition-all duration-300"
                                        style={{
                                          width: `${
                                            project.completion_percentage || 0
                                          }%`,
                                        }}
                                      />
                                    </div>
                                    <span className="text-[10px] font-bold min-w-[28px]">
                                      {project.completion_percentage || 0}%
                                    </span>
                                  </div>
                                </div>

                                <Badge
                                  variant={
                                    project.status === "Completed"
                                      ? "default"
                                      : "secondary"
                                  }
                                  className={
                                    project.status === "Completed"
                                      ? "bg-gradient-to-r from-success to-emerald-400"
                                      : ""
                                  }
                                >
                                  {project.status}
                                </Badge>

                                <div className="flex items-center gap-1">
                                  {isAdmin && (
                                    <>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7"
                                        onClick={() =>
                                          handleEditRecordOpen(project)
                                        }
                                      >
                                        <Edit className="h-3 w-3" />
                                      </Button>

                                      <Button
                                        variant="destructive"
                                        size="icon"
                                        className="h-7 w-7"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          // Use project.id directly from the map loop
                                          handleDeleteRecord(project.id);
                                        }}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Record Dialog */}
      <Dialog open={isAddRecordOpen} onOpenChange={setIsAddRecordOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogDescription>
            Adding record for: <strong>{clientForNewRecord?.name}</strong> (ID:{" "}
            {clientForNewRecord?.id})
          </DialogDescription>
          <DialogHeader>
            <DialogTitle>Add New Record</DialogTitle>
            <DialogDescription>Create a new project record</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Project Name */}
            <div className="grid gap-2">
              <Label htmlFor="new-name">Project Name</Label>
              <Input
                id="new-name"
                value={newRecord.name}
                onChange={(e) =>
                  setNewRecord((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Enter project name"
              />
            </div>

            {/* Description - NEW COLUMN */}
            <div className="grid gap-2">
              <Label htmlFor="new-description">Description</Label>
              <Textarea
                id="new-description"
                value={newRecord.description}
                onChange={(e) =>
                  setNewRecord((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Briefly describe the project goals..."
                className="resize-none"
                rows={3}
              />
            </div>

            {/* Status & Date Row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="new-status">Status</Label>
                <Select
                  value={newRecord.status}
                  onValueChange={(value) =>
                    setNewRecord((prev) => ({ ...prev, status: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Review">Review</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="On Hold">On Hold</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="start-date" className="font-medium">
                  Start Date
                </Label>

                <DatePicker
                  id="start-date"
                  selected={newRecord.startDate}
                  onChange={(date) =>
                    setNewRecord((prev) => ({
                      ...prev,
                      startDate: date,
                    }))
                  }
                  // Formatting to match standard day/month/year
                  dateFormat="dd/MM/yyyy"
                  placeholderText="Select start date"
                  // Styling the input field
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  // Common helpful props
                  isClearable
                  showPopperArrow={false}
                  autoComplete="off"
                />
              </div>
            </div>

            {/* Completion */}
            <div className="grid gap-2">
              <Label htmlFor="new-completion">Completion (%)</Label>
              <Input
                id="new-completion"
                type="number"
                min="0"
                max="100"
                value={newRecord.completion_percentage}
                onChange={(e) =>
                  setNewRecord((prev) => ({
                    ...prev,
                    completion_percentage: parseInt(e.target.value) || 0,
                  }))
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddRecordOpen(false)}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button
              onClick={handleAddRecord}
              className="bg-gradient-to-r from-primary to-secondary"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Record
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Record Dialog */}
      <Dialog open={isEditRecordOpen} onOpenChange={setIsEditRecordOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Record</DialogTitle>
            <DialogDescription>Update project record details</DialogDescription>
          </DialogHeader>
          {editRecord && (
            <div className="space-y-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="record-name">Project Name</Label>
                <Input
                  id="record-name"
                  value={editRecord.milestone_name}
                  onChange={(e) =>
                    setEditRecord((prev) =>
                      prev ? { ...prev, milestone_name: e.target.value } : null,
                    )
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="record-status">Status</Label>
                <Select
                  value={editRecord.status}
                  onValueChange={(value) =>
                    setEditRecord((prev) =>
                      prev ? { ...prev, status: value } : null,
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Review">Review</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="On Hold">On Hold</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="record-date">Start Date</Label>
                <Input
                  id="record-date"
                  value={formatDate(editRecord.start_date)}
                  onChange={(e) =>
                    setEditRecord((prev) =>
                      prev ? { ...prev, start_date: e.target.value } : null,
                    )
                  }
                  placeholder="e.g., Nov 2024"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="record-completion">Completion (%)</Label>
                <Input
                  id="record-completion"
                  type="number"
                  min="0"
                  max="100"
                  value={editRecord.completion_percentage}
                  onChange={(e) =>
                    setEditRecord((prev) =>
                      prev
                        ? {
                            ...prev,
                            completion_percentage:
                              parseInt(e.target.value) || 0,
                          }
                        : null,
                    )
                  }
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEditRecordOpen(false)}
            >
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button
              onClick={handleSaveRecord}
              className="bg-gradient-to-r from-primary to-secondary"
            >
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Helper component for the Stats cards
function StatsCard({ label, value, color }) {
  return (
    <Card className="bg-gray-50/50 border-none shadow-none">
      <CardContent className="p-3 text-center">
        <p className={`text-xl font-bold ${color}`}>{value}</p>
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mt-1">
          {label}
        </p>
      </CardContent>
    </Card>
  );
}
