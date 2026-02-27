// EditProfile.jsx

import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Trash2,
  Save,
  ArrowLeft,
  Loader2,
  User,
  TrendingUp,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { fetchProfileDetails, updateProfileDetails } from "../../api";

export default function EditProfile() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    id: "",
    name: "",
    email: "",
    phone: "",
    location: "",
    company: "",
    joined_date: "",
    status: "",
    image: "",
    video: "",
    total_projects: 0, 
    completed_projects: 0, 
    total_spent: 0, 
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false); 
  const [error, setError] = useState(null);
  const activeProjectsCount = (Number(formData.total_projects) || 0) - (Number(formData.completed_projects) || 0);

useEffect(() => {
    const loadProfileData = async () => {
      if (!projectId) {
        setError("Missing Client ID.");
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchProfileDetails(projectId);

        setFormData({
          id: data.id || "",
          name: data.name || "",
          email: data.email || "",
          phone: data.phone || "",
          location: data.location || "",
          company: data.company || "",
          status: data.status ? data.status.charAt(0).toUpperCase() + data.status.slice(1) : "Active",
          image: data.image || "",
          video: data.video_url || "",
          joined_date: data.joined_date && data.joined_date.trim() !== ""
            ? data.joined_date.substring(0, 10)
            : "",
          total_projects: Number(data.total_projects) || 0,
          completed_projects: Number(data.completed_projects) || 0,
          total_spent: Number(data.total_spent) || 0,
        });
      } catch (err) {
        console.error("Error fetching client data:", err);
        setError("Failed to load client details.");
        toast({
          title: "Error",
          description: "Failed to load client details. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadProfileData();
  }, [projectId]);
 
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

const handleSave = async () => {
    setIsSaving(true);
    try {
      const rawUser = localStorage.getItem('authUser') || localStorage.getItem('user');
      const user = rawUser ? JSON.parse(rawUser) : {};
      const userId = user.id || user.user_id || user._id;

      const payload = {
        ...formData,
        user_id: userId, 
        status: formData.status.toLowerCase(),
        active_projects: activeProjectsCount, // The new column value
        video_url: formData.video,
      };

      await updateProfileDetails(projectId, payload);
      toast({ title: "Profile Updated", description: "Changes saved successfully." });
      navigate("/profile");
    } catch (err) {
      const msg = err.response?.data?.error || err.message;
      toast({ title: "Save Error", description: msg, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    if (
      window.confirm(
        "Are you sure you want to delete this client profile? This action cannot be undone."
      )
    ) {
      toast({
        title: "Client Deleted (Simulated)",
        description: "The client profile has been removed successfully.",
        variant: "destructive",
      });
      navigate("/profile");
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="mr-2 h-6 w-6 animate-spin" />
        <p>Loading client data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center p-10">
        <h1 className="text-xl font-bold text-red-600">Error</h1>
        <p className="text-muted-foreground">{error}</p>
        <Button onClick={() => navigate("/profile")} className="mt-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">
            Edit Client Profile: {formData.name}
          </h1>
          <p className="text-muted-foreground">
            Update personal and company details for Client ID-: {projectId}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" /> Personal Details
          </CardTitle>
          <CardDescription>
            Edit the basic contact and location details.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Client Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => handleInputChange("phone", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => handleInputChange("location", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="company">Company</Label>
              <Input
                id="company"
                value={formData.company}
                onChange={(e) => handleInputChange("company", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Client Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => handleInputChange("status", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Suspended">Suspended</SelectItem> 
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="joined_date">Joined Date</Label>
              <Input
                id="joined_date"
                type="date"
                value={formData.joined_date}
                onChange={(e) =>
                  handleInputChange("joined_date", e.target.value)
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="image">Image URL</Label>
              <Input
                id="image"
                type="url"
                value={formData.image}
                placeholder="URL to profile image"
                onChange={(e) => handleInputChange("image", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="video">Video URL</Label>
              <Input
                id="video"
                type="url"
                value={formData.video}
                placeholder="URL to video"
                onChange={(e) => handleInputChange("video", e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

     <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" /> Project Statistics (Editable)
        </CardTitle>
        <CardDescription>
          Update the project metrics below. The Active Projects count will be automatically calculated.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          <div className="space-y-2">
            <Label htmlFor="total_projects">Total Projects</Label>
            <Input
              id="total_projects"
              type="number"
              value={formData.total_projects}
              onChange={(e) => handleInputChange("total_projects", e.target.value)}
              placeholder="Enter total projects"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="completed_projects">Completed Projects</Label>
            <Input
              id="completed_projects"
              type="number"
              value={formData.completed_projects}
              onChange={(e) => handleInputChange("completed_projects", e.target.value)}
              placeholder="Enter completed projects"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="total_spent">Total Spent</Label>
            <Input
              id="total_spent"
              type="number"
              value={formData.total_spent}
              onChange={(e) => handleInputChange("total_spent", e.target.value)}
              placeholder="Enter total amount spent"
            />
          </div>

        </div>
      </CardContent>
    </Card>

      <div className="flex gap-3">
        <Button onClick={() => navigate("/profile")} variant="outline">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>        
      </div>
    </div>
  );
}