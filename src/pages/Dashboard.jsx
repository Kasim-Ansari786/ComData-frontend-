import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { FolderKanban, CreditCard, FileText, Bell, TrendingUp, Clock, Users, ShoppingCart, BarChart3, TrendingDown, Eye } from "lucide-react";
import { fetchProject } from "../../api";

// Import Recharts components
import { 
  BarChart, Bar, LineChart, Line, AreaChart, Area, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';

// --- DATA DEFINITIONS ---

// Data for the main header cards (Daily Visits, Revenue, Orders, Users)
const headerStats = [
  { name: "DAILY VISITS", value: "8,652", icon: Eye, change: "2.87% Since last month", trend: 'down', color: 'bg-pink-600' },
  { name: "REVENUE", value: "₹9,254.62", icon: BarChart3, change: "18.25% Since last month", trend: 'up', color: 'bg-purple-600' },
  { name: "ORDERS", value: "753", icon: ShoppingCart, change: "5.78% Since last month", trend: 'down', color: 'bg-sky-500' },
  { name: "USERS", value: "63,154", icon: Users, change: "8.22% Since last month", trend: 'up', color: 'bg-teal-500' },
];

// Data for the Weekly Sales Report Chart (Bar + Line)
const weeklySalesData = [
  { name: 'Sunday', Revenue: 420, Sales: 300, Profit: 350 },
  { name: 'Monday', Revenue: 500, Sales: 350, Profit: 250 },
  { name: 'Tuesday', Revenue: 400, Sales: 320, Profit: 300 },
  { name: 'Wednesday', Revenue: 520, Sales: 400, Profit: 450 },
  { name: 'Thursday', Revenue: 200, Sales: 180, Profit: 150 },
  { name: 'Friday', Revenue: 450, Sales: 400, Profit: 380 },
  { name: 'Saturday', Revenue: 200, Sales: 380, Profit: 400 },
];


const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-2 border shadow-lg rounded-md text-sm">
        <p className="font-bold">{label}</p>
        {payload.map((p, index) => (
          <p key={index} style={{ color: p.color }}>
            {`${p.name}: $${p.value}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// Weekly Sales Report Chart (can accept dynamic data)
const WeeklySalesChart = ({ data }) => (
  <ResponsiveContainer width="100%" height={300}>
    <BarChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e0e0e0" />
      <XAxis dataKey="name" axisLine={false} tickLine={false} />
      <YAxis axisLine={false} tickLine={false} />
      <Tooltip content={<CustomTooltip />} />
      <Legend iconType="circle" wrapperStyle={{ paddingTop: 10 }} />
      <Bar dataKey="Projects" fill="#4BC0C0" name="Projects" />
    </BarChart>
  </ResponsiveContainer>
);


// --- MAIN DASHBOARD COMPONENT ---

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);

  const formatDate = (date) => {
    if (!date) return "-";
    try {
      const d = new Date(date);
      if (isNaN(d)) return "-";
      return d.toLocaleDateString();
    } catch (e) {
      return "-";
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await fetchProject();
        if (!mounted) return;
        setProjects(Array.isArray(data) ? data : (data ? [data] : []));
      } catch (err) {
        console.error("Failed to load projects for dashboard:", err);
      } finally {
        if (mounted) setLoadingProjects(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Compute weekly project counts by weekday (Sun..Sat) from project start dates
  const computeWeeklyProjectData = (items) => {
    const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    const map = days.map((d) => ({ name: d, Projects: 0 }));
    if (!Array.isArray(items)) return map;
    items.forEach((p) => {
      const raw = p.start_date || p.startDate || p.created_at || p.createdAt || p.start || null;
      if (!raw) return;
      const d = new Date(raw);
      if (isNaN(d)) return;
      const idx = d.getDay();
      map[idx].Projects = (map[idx].Projects || 0) + 1;
    });
    return map;
  };

  const weeklyProjectsChartData = computeWeeklyProjectData(projects);
  return (
    <div className="space-y-6 p-4 md:p-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {headerStats.map((stat) => (
          <Card key={stat.name} className={`text-white p-6 ${stat.color} rounded-xl shadow-lg transition-all hover:shadow-xl`}>
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-semibold opacity-80 tracking-wider">{stat.name}</h2>
              <div className="p-2 rounded-full border border-white/30">
                <stat.icon className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <p className="text-4xl font-bold">{stat.value}</p>
              <div className={`flex items-center text-xs font-medium ${stat.trend === 'up' ? 'text-green-200' : 'text-red-200'}`}>
                {stat.trend === 'up' ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
                {stat.change}
              </div>
            </div>
          </Card>
        ))}
      </div>
      
      {/* 2. Charts Section (Weekly Sales and Yearly Sales) */}
      <div className="space-y-6 p-4 md:p-8">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Weekly Project Report</CardTitle>
          </CardHeader>
          <CardContent>
            <WeeklySalesChart data={weeklyProjectsChartData.length ? weeklyProjectsChartData : weeklySalesData} />
            {/* <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 text-center gap-4">
              <div className="p-3">
                <p className="text-xs text-muted-foreground">Current Week</p>
                <p className="text-xl font-bold text-primary">₹506.54</p>
              </div>
              <div className="p-3">
                <p className="text-xs text-muted-foreground">Previous Week</p>
                <p className="text-xl font-bold text-muted-foreground">₹305.25</p>
              </div>
              <div className="p-3">
                <p className="text-xs text-muted-foreground">Conversation</p>
                <p className="text-xl font-bold text-primary">3.27%</p>
              </div>
              <div className="p-3">
                <p className="text-xs text-muted-foreground">Customers</p>
                <p className="text-xl font-bold text-primary">3k</p>
              </div>
            </div> */}
          </CardContent>
        </Card>       
      </div>
    
      {/* 3. Bottom Section (Chat Widget and Projects Table) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xl font-semibold">Projects</CardTitle>
            <div className="flex space-x-2">
              <span className="text-sm text-muted-foreground">{loadingProjects ? 'Loading...' : `${projects.length} projects`}</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Project Name</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Start Date</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dependency</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Remarks</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ownership</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Early By</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Delayed By</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Responsible</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {projects.map((project, idx) => {
                    const id = project.id || project._id || project.project_id || idx + 1;
                    const name = project.project_name || project.ProjectName || project.name || project.title || "-";
                    const startDate = project.start_date || project.startDate || project.start || project.created_at || null;
                    const dueDate = project.due_date || project.dueDate || project.endDate || project.due || null;
                    const status = project.status || project.completion || project.state || project.project_status || "-";
                    const dependency = project.dependency || project.depends_on || "-";
                    const remarks = project.remarks || project.description || "-";
                    const ownership = project.ownership || project.assign || project.owner || "-";
                    const earlyBy = (project.early_by ?? project.earlyBy ?? project.early) || "-";
                    const delayedBy = (project.delayed_by ?? project.delayedBy ?? project.delayed) || "-";
                    const responsible = project.responsible || project.responsibility || project.assignee || "-";

                    return (
                      <tr key={id}>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">{id}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{name}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">{formatDate(startDate)}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">{formatDate(dueDate)}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge variant="default" className="bg-green-500 hover:bg-green-500/90 text-white rounded-sm text-xs">
                            {String(status)}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{dependency}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{remarks}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{ownership}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{earlyBy}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{delayedBy}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{responsible}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}