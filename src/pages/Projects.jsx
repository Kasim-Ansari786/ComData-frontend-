import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Edit,
  Plus,
  Search,
  Trash2,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Eye,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  fetchProject,
  fetchProjectsByEmail,
  addProject,
  addtaskdata,
  deleteprojectdata,
} from "../../api";

const emptyTask = {
  ProjectName: "",
  status: "Pending",
  department: "",
  startDate: "",
  endDate: "",
  dependency: "",
  remarks: "",
  ownership: "",
  projectEmail: "", // Add projectEmail
  earlyBy: "",
  delayedBy: "",
  responsible: "",
};

const departments = [
  "Engineering",
  "Backend",
  "QA",
  "Marketing",
  "Design",
  "Operations",
  "HR",
  "Finance",
];

const statuses = [
  "Pending",
  "In Progress",
  "Completed",
  "Delayed",
  "Cancelled",
];

const statusVariant = (status) => {
  switch (status) {
    case "Completed":
      return "default";
    case "In Progress":
      return "secondary";
    case "Delayed":
      return "destructive";
    default:
      return "outline";
  }
};

const getUserId = () => {
  return (
    localStorage.getItem("userId") ||
    localStorage.getItem("user_id") ||
    localStorage.getItem("tenantId")
  );
};

export default function Projects() {
  const { user } = useAuth();
  const isClient = user?.role === "client";

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  // Dialog States
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isQuickEditOpen, setIsQuickEditOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  // Data States
  const [editTask, setEditTask] = useState(null);
  const [viewDetailTask, setViewDetailTask] = useState(null);
  const [quickEditTask, setQuickEditTask] = useState(null);
  const [newTask, setNewTask] = useState({ ...emptyTask });
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [loadingView, setLoadingView] = useState(false);
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);

      let data = [];
      if (isClient && user?.email) {
        data = await fetchProjectsByEmail(user.email);
      } else {
        const userId = getUserId();
        data = await fetchProject(userId);
      }

      const normalized = (Array.isArray(data) ? data : []).map((item, idx) => ({
        id: item.id || item.ID || idx + 1,
        srNumber: item.sr_number || item.srNumber || idx + 1,
        ProjectName: item.project_name || item.ProjectName || "N/A",
        ownership:
          item.client_name ||
          item.project_email ||
          item.owner ||
          item.ownership ||
          "N/A",
        department: item.department || item.dept || "Unassigned",
        status: item.status || "Pending",
        startDate: item.start_date || item.startDate || "",
        endDate: item.due_date || item.endDate || "",
        dependency: item.dependency || "",
        remarks: item.remarks || "",
        earlyBy: item.early_by || item.earlyBy || "",
        delayedBy: item.delayed_by || item.delayedBy || "",
        responsible: item.responsible || "",
      }));
      const isDev =
        typeof import.meta !== "undefined"
          ? import.meta.env && import.meta.env.MODE !== "production"
          : process.env.NODE_ENV !== "production";
      if ((normalized.length === 0 || !normalized) && isDev && !isClient) {
        setTasks(DUMMY_PROJECTS);
      } else {
        setTasks(normalized);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch projects.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const navigate = useNavigate();

  const handleViewClick = (id) => {
    try {
      navigate(`/add-projects?id=${encodeURIComponent(String(id))}`);
    } catch (e) {
      console.error("Navigation failed:", e);
    }
  };

  const handleAdd = async () => {
    if (!newTask.ProjectName) {
      toast({
        title: "Validation Error",
        description: "Project Name is required.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const payload = {
        project_name: newTask.ProjectName,
        status: newTask.status,
        department: newTask.department,
        start_date: newTask.startDate,
        due_date: newTask.endDate,
        description: newTask.remarks,
        project_email: newTask.projectEmail || "",
        client_name: newTask.ownership,
      };

      const res = await addProject(payload);

      if (res && res.project) {
        toast({ title: "Success", description: "Project added successfully!" });
        setIsAddOpen(false);
        setNewTask({ ...emptyTask });
        loadProjects(); // refresh the list
      }
    } catch (err) {
      toast({
        title: "Error",
        description: err.message || "Failed to add project.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEdit = () => {
    if (!editTask) return;
    setTasks((prev) => prev.map((t) => (t.id === editTask.id ? editTask : t)));
    setIsEditOpen(false);
    toast({ title: "Updated", description: "Project changes saved locally." });
  };

  const handleQuickSave = async () => {
    if (!quickEditTask) return;

    try {
      const userId =
        localStorage.getItem("userId") ||
        localStorage.getItem("user_id") ||
        localStorage.getItem("tenantId");

      const taskData = {
        dependency: quickEditTask.dependency,
        remarks: quickEditTask.remarks,
        ownership: quickEditTask.ownership,
        early_by: quickEditTask.earlyBy,
        delayed_by: quickEditTask.delayedBy,
        responsible: quickEditTask.responsible,
        clickedRowId: quickEditTask.id,
        user_id: userId,
      };
      await addtaskdata(taskData);
      setTasks((prev) =>
        prev.map((t) => (t.id === quickEditTask.id ? quickEditTask : t)),
      );

      setIsQuickEditOpen(false);
      toast({
        title: "Success",
        description: "Task saved to database successfully.",
      });
    } catch (error) {
      console.error("Save failed:", error);
      toast({
        title: "Error",
        description: "Failed to save to database. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    if (!taskToDelete) return;

    try {
      await deleteprojectdata(taskToDelete);
      setTasks((prev) => prev.filter((t) => t.id !== taskToDelete));

      toast({
        title: "Deleted",
        description: "Project removed successfully.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete the project. Please try again.",
      });
      console.error("Delete error:", error);
    } finally {
      setIsDeleteAlertOpen(false);
      setTaskToDelete(null);
    }
  };

  const formatDateDisplay = (value) => {
    if (!value) return "-";
    const d = new Date(value);
    return isNaN(d.getTime()) ? "-" : d.toLocaleDateString();
  };

  const filteredTasks = tasks.filter((t) => {
    const q = searchQuery.toLowerCase();
    return (
      t.ProjectName.toLowerCase().includes(q) ||
      t.department.toLowerCase().includes(q) ||
      t.responsible.toLowerCase().includes(q)
    );
  });

  const currentRecords = filteredTasks.slice(
    (currentPage - 1) * recordsPerPage,
    currentPage * recordsPerPage,
  );
  const totalPages = Math.ceil(filteredTasks.length / recordsPerPage);

  const renderFormFields = (data, onChange) => (
    <div className="grid grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-2">
      <div className="space-y-2 col-span-2">
        <Label>Project Name *</Label>
        <Input
          placeholder="Enter project title"
          value={data.ProjectName}
          onChange={(e) => onChange("ProjectName", e.target.value)}
          required
        />
      </div>

      <div className="space-y-2 col-span-2">
        <Label>Owner / Assigned To</Label>
        <Input
          placeholder="Enter owner name"
          value={data.ownership}
          onChange={(e) => onChange("ownership", e.target.value)}
        />
      </div>

      <div className="space-y-2 col-span-2">
        <Label>Project Email (Client Login)</Label>
        <Input
          placeholder="client@example.com"
          type="email"
          value={data.projectEmail || ""}
          onChange={(e) => onChange("projectEmail", e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label>Department</Label>
        <Select
          value={data.department}
          onValueChange={(v) => onChange("department", v)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select dept" />
          </SelectTrigger>
          <SelectContent>
            {departments.map((d) => (
              <SelectItem key={d} value={d}>
                {d}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Status</Label>
        <Select
          value={data.status}
          onValueChange={(v) => onChange("status", v)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {statuses.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Start Date</Label>
        <Input
          type="date"
          value={data.startDate}
          onChange={(e) => onChange("startDate", e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label>End Date</Label>
        <Input
          type="date"
          value={data.endDate}
          onChange={(e) => onChange("endDate", e.target.value)}
        />
      </div>

      <div className="col-span-2 space-y-2">
        <Label>Remarks</Label>
        <Textarea
          placeholder="Add any additional notes..."
          value={data.remarks}
          onChange={(e) => onChange("remarks", e.target.value)}
          rows={2}
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background p-6 md:p-10">
      <div className="max-w-[1400px] mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
            <FolderKanban className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Project Management
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Track and manage all project tasks
            </p>
          </div>
        </div>

        <Card className="shadow-sm border-border">
          <CardHeader className="pb-4 flex flex-row items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search projects..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-9"
              />
            </div>
            {/* Add Project button — visible to any authenticated user */}
            {user?.role === "admin" && (
              <Button
                className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 flex items-center gap-2"
                onClick={() => {
                  setNewTask({ ...emptyTask });
                  setIsAddOpen(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Project
              </Button>
            )}
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-[60px]">Sr.</TableHead>
                  <TableHead>Project Name</TableHead>
                  <TableHead>Client Name</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentRecords.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="text-center py-10 text-muted-foreground"
                    >
                      No projects found.
                    </TableCell>
                  </TableRow>
                ) : (
                  currentRecords.map((task) => (
                    <TableRow
                      key={task.id}
                      className="hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => handleViewClick(task.id)}
                    >
                      <TableCell className="text-xs text-muted-foreground">
                        {task.srNumber}
                      </TableCell>
                      <TableCell className="font-semibold">
                        {task.ProjectName}
                      </TableCell>
                      <TableCell>{task.ownership}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{task.department}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(task.status)}>
                          {task.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {formatDateDisplay(task.startDate)}
                      </TableCell>
                      <TableCell className="text-xs">
                        {formatDateDisplay(task.endDate)}
                      </TableCell>
                      <TableCell
                        className="text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewClick(task.id)}
                            title="View"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {user?.role === "admin" && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setEditTask({ ...task });
                                  setIsEditOpen(true);
                                }}
                                title="Edit"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>

                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive"
                                onClick={() => {
                                  setTaskToDelete(task.id);
                                  setIsDeleteAlertOpen(true);
                                }}
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-4 border-t border-border">
                <p className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => p - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* VIEW DIALOG */}
        <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>
                Project Details —{" "}
                {viewDetailTask?.projectname ||
                  viewDetailTask?.ProjectName ||
                  "Details"}
              </DialogTitle>
              <DialogDescription>
                Full breakdown of project requirements.
              </DialogDescription>
            </DialogHeader>

            {loadingView ? (
              <div className="flex justify-center items-center py-10">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span className="ml-3">Loading details...</span>
              </div>
            ) : Array.isArray(viewDetailTask) && viewDetailTask.length > 0 ? (
              <div className="overflow-auto rounded-md border border-border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Dependency</TableHead>
                      <TableHead>Ownership</TableHead>
                      <TableHead>Early By</TableHead>
                      <TableHead>Delayed By</TableHead>
                      <TableHead>Responsible</TableHead>
                      <TableHead>Remarks</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {viewDetailTask.map((row, i) => (
                      <TableRow key={row.id || i}>
                        <TableCell>{row.dependency || "-"}</TableCell>
                        <TableCell>
                          {row.ownership || row.owner || "-"}
                        </TableCell>
                        <TableCell>
                          {row.early_by ?? row.earlyBy ?? "-"}
                        </TableCell>
                        <TableCell>
                          {row.delayed_by ?? row.delayedBy ?? "-"}
                        </TableCell>
                        <TableCell>{row.responsible || "-"}</TableCell>
                        <TableCell>{row.remarks || "-"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : viewDetailTask && typeof viewDetailTask === "object" ? (
              <div className="overflow-auto rounded-md border border-border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Dependency</TableHead>
                      <TableHead>Ownership</TableHead>
                      <TableHead>Early By</TableHead>
                      <TableHead>Delayed By</TableHead>
                      <TableHead>Responsible</TableHead>
                      <TableHead>Remarks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell>{viewDetailTask.dependency || "-"}</TableCell>
                      <TableCell>{viewDetailTask.ownership || "-"}</TableCell>
                      <TableCell>
                        {viewDetailTask.early_by ||
                          viewDetailTask.earlyBy ||
                          "-"}
                      </TableCell>
                      <TableCell>
                        {viewDetailTask.delayed_by ||
                          viewDetailTask.delayedBy ||
                          "-"}
                      </TableCell>
                      <TableCell>{viewDetailTask.responsible || "-"}</TableCell>
                      <TableCell>{viewDetailTask.remarks || "-"}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                No data available.
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsViewOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ADD DIALOG */}
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Project</DialogTitle>
            </DialogHeader>
            {renderFormFields(newTask, (field, value) =>
              setNewTask((prev) => ({ ...prev, [field]: value })),
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                Cancel
              </Button>
              <Button
                className="bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                onClick={handleAdd}
                disabled={loading}
              >
                {loading ? "Saving..." : "Create Project"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* QUICK EDIT DIALOG */}
        <Dialog open={isQuickEditOpen} onOpenChange={setIsQuickEditOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Quick Edit Details</DialogTitle>
            </DialogHeader>
            {quickEditTask && (
              <div className="grid grid-cols-2 gap-4 py-2">
                <div className="space-y-1">
                  <Label>Dependency</Label>
                  <Input
                    value={quickEditTask.dependency}
                    onChange={(e) =>
                      setQuickEditTask({
                        ...quickEditTask,
                        dependency: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Ownership</Label>
                  <Input
                    value={quickEditTask.ownership}
                    onChange={(e) =>
                      setQuickEditTask({
                        ...quickEditTask,
                        ownership: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Early By (Days)</Label>
                  <Input
                    type="number"
                    value={quickEditTask.earlyBy}
                    onChange={(e) =>
                      setQuickEditTask({
                        ...quickEditTask,
                        earlyBy: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Delayed By (Days)</Label>
                  <Input
                    type="number"
                    value={quickEditTask.delayedBy}
                    onChange={(e) =>
                      setQuickEditTask({
                        ...quickEditTask,
                        delayedBy: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  <Label>Responsible</Label>
                  <Input
                    value={quickEditTask.responsible}
                    onChange={(e) =>
                      setQuickEditTask({
                        ...quickEditTask,
                        responsible: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  <Label>Task Remark</Label>
                  <Textarea
                    value={quickEditTask.remarks}
                    onChange={(e) =>
                      setQuickEditTask({
                        ...quickEditTask,
                        remarks: e.target.value,
                      })
                    }
                    rows={3}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsQuickEditOpen(false)}
              >
                Close
              </Button>
              <Button
                className="bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                onClick={handleQuickSave}
              >
                Save Details
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* EDIT DIALOG */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Project</DialogTitle>
            </DialogHeader>
            {editTask &&
              renderFormFields(editTask, (field, value) =>
                setEditTask((prev) => ({ ...prev, [field]: value })),
              )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveEdit}>Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DELETE ALERT */}
        <AlertDialog
          open={isDeleteAlertOpen}
          onOpenChange={setIsDeleteAlertOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Project?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone and will remove the project from
                the dashboard.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
