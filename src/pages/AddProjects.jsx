import { useState } from "react";
const StatusBadge = ({ status }) => {
  const color =
    status === "completed"
      ? "text-green-600"
      : status === "in_progress"
        ? "text-blue-600"
        : status === "delayed"
          ? "text-red-600"
          : "text-muted-foreground";
  return <span className={`text-sm font-medium ${color}`}>{status}</span>;
};
// Initial dummy project used when no `project` prop is provided

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  ArrowLeft,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  readTenantIdFromStorage,
  addtaskdata,
  fetchProjectDetailsById,
  fetchtaskdata,
} from "../../api";
import { useEffect } from "react";

const INITIAL_PROJECT = {
  id: null,
  name: "Project",
  status: "pending",
  description: "",
  milestones: [],
  columns: [],
};

export const ProjectDetail = ({ project, onBack, onUpdate }) => {
  const [milestoneForm, setMilestoneForm] = useState({ title: "", date: "" });
  const [milestoneOpen, setMilestoneOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [editMilestoneOpen, setEditMilestoneOpen] = useState(false);
  const [columnForm, setColumnForm] = useState({
    dependency: "",
    ownership: "",
    early_by: "",
    delayed_by: "",
    responsible: "",
    remarks: "",
  });
  const [columnOpen, setColumnOpen] = useState(false);
  const [editingColumn, setEditingColumn] = useState(null);
  const [editColumnOpen, setEditColumnOpen] = useState(false);
  const [projectState, setProjectState] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Determine active project id from prop, local state, or URL query (?id=)
  const activeProjectId =
    (project && project.id) ||
    (projectState && projectState.id) ||
    (typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("id")
      : null);

  const localProject = project || projectState || INITIAL_PROJECT;

  useEffect(() => {
    const loadFullProjectData = async () => {
      if (!activeProjectId) return;

      try {
        setLoading(true);
        const data = await fetchProjectDetailsById(activeProjectId);

        const fetchedProject = {
          id: data.id ?? activeProjectId,
          name: data.project_name || data.name || "Project",
          status: data.status || "active",
          description: data.description || "",
          milestones: [],
          columns: [],
        };

        // Parallel fetch for Tasks and Milestones
        const [tasks, milestones] = await Promise.all([
          fetchtaskdata(activeProjectId).catch(() => []),
          //fetchMilestoneData(activeProjectId).catch(() => [])
        ]);

        fetchedProject.columns = (tasks || []).map((t, idx) => ({
          id: t.id ?? `t${idx}`,
          project_id: t.project_id ?? activeProjectId,
          task: t.task || "",
          department: t.department || "",
          start_date: t.start_date?.split("T")[0] || "",
          end_date: t.end_date?.split("T")[0] || "",
          dependency: t.dependency || "",
          ownership: t.ownership || "",
          early_by: t.early_by || 0,
          delayed_by: t.delayed_by || 0,
          responsible: t.responsible || "",
          remarks: t.remarks || "",
        }));

        fetchedProject.milestones = (milestones || []).map((m, idx) => ({
          id: m.id ?? `m${idx}`,
          title: m.milestone || m.milestone_name || "", // DB uses 'milestone'
          date: m.milestone_date ? m.milestone_date.split("T")[0] : "",
          status: m.status || "pending",
          clientApproval: m.client_approval || "pending",
          adminApproval: m.admin_approval || "pending",
        }));

        setProjectState(fetchedProject);
      } catch (err) {
        console.error("Error loading project:", err);
        // If the project was not found, navigate back to the projects list
        const msg =
          (err && err.message) ||
          (err &&
            err.response &&
            err.response.data &&
            err.response.data.message) ||
          "";
        if (
          String(msg).toLowerCase().includes("project not found") &&
          typeof onBack === "function"
        ) {
          toast({
            title: "Not found",
            description: "Project not found, returning to list.",
            variant: "destructive",
          });
          onBack();
          return;
        }
        toast({
          title: "Error",
          description: "Failed to load project",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadFullProjectData();
  }, [activeProjectId]);

  const updateMilestone = (e) => {
    e.preventDefault();
    if (!editingMilestone) return;
    const milestones = (localProject.milestones || []).map((m) =>
      m.id === editingMilestone.id ? editingMilestone : m,
    );
    onUpdate({ ...localProject, milestones });
    setEditingMilestone(null);
    setEditMilestoneOpen(false);
  };

  const deleteMilestone = (id) => {
    onUpdate({
      ...localProject,
      milestones: (localProject.milestones || []).filter((m) => m.id !== id),
    });
  };

  const addColumn = async (e) => {
    e.preventDefault();

    try {
      const userId =
        Number(
          readTenantIdFromStorage() ||
            localStorage.getItem("userId") ||
            (localProject && (localProject.user_id || localProject.userId)) ||
            null,
        ) || null;

      const payload = {
        project_id: Number(localProject.id),
        user_id: userId,
        task: columnForm.task,
        department: columnForm.department,
        start_date: columnForm.start_date,
        end_date: columnForm.end_date,
        dependency: columnForm.dependency,
        ownership: columnForm.ownership,
        early_by: columnForm.early_by ? Number(columnForm.early_by) : 0,
        delayed_by: columnForm.delayed_by ? Number(columnForm.delayed_by) : 0,
        responsible: columnForm.responsible,
        remarks: columnForm.remarks,
      };

      const response = await addtaskdata(payload);
      const inserted =
        response?.insertedRow || response?.data || response || {};
      const newColumn = {
        id: inserted?.id || inserted?.ID || `c${Date.now()}`,
        ...payload,
        ...inserted,
      };

      setProjectState((prev) => ({
        ...(prev || localProject),
        columns: [
          ...((prev && prev.columns) || localProject.columns || []),
          newColumn,
        ],
      }));

      if (typeof onUpdate === "function") {
        try {
          onUpdate({
            ...localProject,
            columns: [...(localProject.columns || []), newColumn],
          });
        } catch (err) {
          console.error("onUpdate callback failed:", err);
        }
      }

      // ✅ Reset form
      setColumnForm({
        task: "",
        department: "",
        start_date: "",
        end_date: "",
        dependency: "",
        ownership: "",
        early_by: "",
        delayed_by: "",
        responsible: "",
        remarks: "",
      });

      setColumnOpen(false);

      toast({
        title: "Column added",
        description: "Tracking entry added successfully.",
      });
    } catch (error) {
      console.error("Add Column Failed:", error);
      toast({
        title: "Error",
        description: "Failed to add column.",
        variant: "destructive",
      });
    }
  };

  const updateColumn = (e) => {
    e.preventDefault();
    if (!editingColumn) return;
    const columns = (localProject.columns || []).map((c) =>
      c.id === editingColumn.id ? editingColumn : c,
    );
    onUpdate({ ...localProject, columns });
    setEditingColumn(null);
    setEditColumnOpen(false);
  };

  const deleteColumn = (id) => {
    onUpdate({
      ...localProject,
      columns: (localProject.columns || []).filter((c) => c.id !== id),
    });
  };

  // function ProjectDetails() {
  const navigate = useNavigate();

  const handleBack = () => {
    navigate("/projects"); // 👈 your project page route
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleBack}
          className="shrink-0"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{localProject.name}</h1>
            <StatusBadge status={localProject.status} />
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {localProject.id} · {localProject.description}
          </p>
        </div>
      </div>

      {/* Client Columns */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-lg">
            Project Tracking (Client View)
          </CardTitle>
          <Dialog open={columnOpen} onOpenChange={setColumnOpen}>
            <DialogTrigger asChild>
              <Button
                size="sm"
                className="gap-1.5 bg-accent text-accent-foreground hover:bg-accent/90"
              >
                <Plus className="h-3.5 w-3.5" /> Add Entry
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Tracking Entry</DialogTitle>
              </DialogHeader>

              <form onSubmit={addColumn} className="space-y-4 mt-2">
                {[
                  "task",
                  "department",
                  "start_date",
                  "end_date",
                  "dependency",
                  "ownership",
                  "early_by",
                  "delayed_by",
                  "responsible",
                  "remarks",
                ].map((field) => (
                  <div
                    key={field}
                    className="grid grid-cols-3 items-center gap-4"
                  >
                    <Label className="capitalize col-span-1">
                      {field.replace("_", " ")}
                    </Label>

                    <Input
                      type={
                        field === "start_date" || field === "end_date"
                          ? "date"
                          : field === "early_by" || field === "delayed_by"
                            ? "number"
                            : "text"
                      }
                      min={
                        field === "early_by" || field === "delayed_by"
                          ? 0
                          : undefined
                      }
                      className="col-span-2"
                      value={columnForm[field] || ""}
                      onChange={(e) =>
                        setColumnForm((f) => ({
                          ...f,
                          [field]: e.target.value,
                        }))
                      }
                      required={field !== "remarks"}
                    />
                  </div>
                ))}

                <Button
                  type="submit"
                  className="w-full bg-accent text-accent-foreground hover:bg-accent/90 mt-4"
                >
                  Add Entry
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {/* Edit Column Dialog */}
          <Dialog open={editColumnOpen} onOpenChange={setEditColumnOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Tracking Entry</DialogTitle>
              </DialogHeader>
              {editingColumn && (
                <form onSubmit={updateColumn} className="space-y-3 mt-2">
                  {[
                    "dependency",
                    "ownership",
                    "early_by",
                    "delayed_by",
                    "responsible",
                    "remarks",
                  ].map((field) => (
                    <div key={field}>
                      <Label className="capitalize">
                        {field.replace("_", " ")}
                      </Label>
                      <Input
                        value={editingColumn[field]}
                        onChange={(e) =>
                          setEditingColumn({
                            ...editingColumn,
                            [field]: e.target.value,
                          })
                        }
                        required={field !== "remarks"}
                      />
                    </div>
                  ))}
                  <Button
                    type="submit"
                    className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
                  >
                    Save Changes
                  </Button>
                </form>
              )}
            </DialogContent>
          </Dialog>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="sticky left-0 z-20 bg-muted border-r w-[120px]">
                    Project ID
                  </TableHead>
                  <TableHead>Task</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Dependency</TableHead>
                  <TableHead>Ownership</TableHead>
                  <TableHead>Early By</TableHead>
                  <TableHead>Delayed By</TableHead>
                  <TableHead>Responsible</TableHead>
                  <TableHead>Remarks</TableHead>
                  <TableHead className="sticky right-0 z-20 bg-muted border-l text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(localProject.columns || []).length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="text-center text-muted-foreground py-8"
                    >
                      No tracking entries yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  (localProject.columns || []).map((col, idx) => (
                    <TableRow key={col.id ?? `col-${idx}`}>
                      <TableCell className="font-mono text-xs font-medium">
                        {col.project_id}
                      </TableCell>
                      <TableCell>{col.task}</TableCell>
                      <TableCell>{col.start_date}</TableCell>
                      <TableCell>{col.end_date}</TableCell>
                      <TableCell> {col.department}</TableCell>
                      <TableCell>{col.dependency}</TableCell>
                      <TableCell>{col.ownership}</TableCell>
                      <TableCell className="text-success font-medium">
                        {col.early_by}
                      </TableCell>
                      <TableCell className="text-destructive font-medium">
                        {col.delayed_by}
                      </TableCell>
                      <TableCell>{col.responsible}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {col.remarks}
                      </TableCell>
                      {user?.role === "admin" && (
                        <TableCell>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => {
                                setEditingColumn(col);
                                setEditColumnOpen(true);
                              }}
                              className="text-muted-foreground hover:text-foreground transition-colors"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>

                            <button
                              onClick={() => deleteColumn(col.id)}
                              className="text-muted-foreground hover:text-destructive transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProjectDetail;
