import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MessageSquare, Send, Clock, CheckCheck, Phone, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const clients = [
  { id: "C001", name: "Rahul Sharma", phone: "919876543210", project: "E-Commerce Platform", status: "Active" },
  { id: "C002", name: "Priya Patel", phone: "919812345678", project: "Mobile App", status: "Active" },
  { id: "C003", name: "Amit Kumar", phone: "919898765432", project: "CRM Dashboard", status: "On Hold" },
  { id: "C004", name: "Sneha Reddy", phone: "919845671234", project: "Payment Gateway", status: "Active" },
  { id: "C005", name: "Vikram Singh", phone: "919823456789", project: "Inventory System", status: "Completed" },
];

const chatHistory = [
  {
    id: 1,
    date: "Nov 28, 2024",
    messages: [
      { sender: "client", text: "Hello, I need help with the payment integration", time: "10:30 AM" },
      { sender: "support", text: "Hi! I'd be happy to help you with that. What specific issue are you facing?", time: "10:32 AM" },
      { sender: "client", text: "The Razorpay webhook isn't working properly", time: "10:35 AM" },
      { sender: "support", text: "Let me check your configuration. Can you share the error message?", time: "10:36 AM" },
    ],
    status: "Resolved",
  },
  {
    id: 2,
    date: "Nov 25, 2024",
    messages: [
      { sender: "client", text: "When will the mobile app be ready for testing?", time: "2:15 PM" },
      { sender: "support", text: "The testing build will be ready by end of this week.", time: "2:20 PM" },
      { sender: "client", text: "Perfect, thank you!", time: "2:21 PM" },
    ],
    status: "Resolved",
  },
];

const WhatsAppIcon = ({ className = "" }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

export default function Support() {
  const [newMessage, setNewMessage] = useState("");
  const navigate = useNavigate();

  const handleSendMessage = () => {
    if (newMessage.trim()) {
      alert("Message sent: " + newMessage);
      setNewMessage("");
    }
  };

  const openWhatsApp = (phone) => {
    window.open(`https://wa.me/${phone}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-bold">Support Chat</h1>
            <p className="text-xs text-muted-foreground">Client communication & WhatsApp</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-6 space-y-6">
        {/* Client WhatsApp Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <WhatsAppIcon className="h-5 w-5 text-green-500" />
              Client Directory
            </CardTitle>
            <CardDescription>Click the WhatsApp icon to start a chat with the client</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Phone Number</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>WhatsApp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clients.map(client => (
                    <TableRow key={client.id}>
                      <TableCell className="font-mono text-xs font-medium">{client.id}</TableCell>
                      <TableCell className="font-medium">{client.name}</TableCell>
                      <TableCell className="text-muted-foreground">+{client.phone}</TableCell>
                      <TableCell>{client.project}</TableCell>
                      <TableCell>
                        <Badge variant={client.status === "Active" ? "default" : client.status === "On Hold" ? "secondary" : "outline"}>
                          {client.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => openWhatsApp(client.phone)}
                          className="text-green-500 hover:text-green-600 transition-colors p-1 rounded-md hover:bg-green-500/10"
                          title={`Chat with ${client.name} on WhatsApp`}
                        >
                          <WhatsAppIcon className="h-5 w-5" />
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}