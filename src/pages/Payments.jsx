import { useState, useEffect, useMemo } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Download,
  CreditCard,
  DollarSign,
  TrendingUp,
  FileText,
  Pencil,
  ExternalLink,
  Plus,
} from "lucide-react";
import { toast as notify, ToastContainer } from "react-toastify"; // react-toastify notifier
import { useToast } from "@/hooks/use-toast";

import "react-toastify/dist/ReactToastify.css"; // Import the CSS
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

import {
  createInvoice,
  getToken,
  getUserInvoices,
  getInvoiceById,
  updateInvoiceData,
} from "../../api";

const safeFormatDate = (date) => {
  if (!date) return "";
  const d = new Date(date);
  return d.toISOString().split("T")[0];
};

const displayFormatDate = (date) => {
  if (!date) return "Pick a date";
  return new Date(date).toLocaleDateString("en-IN");
};

export default function Payments() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast: uiToast } = useToast();
  const [paymentHistory, setPaymentHistory] = useState();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newPayment, setNewPayment] = useState({
    id: 0,
    invoiceNumber: "",
    issueDate: "",
    dueDate: "",
    project: "",
    status: "Pending",
    items: [{ description: "", quantity: 1, rate: 0, amount: 0 }],
    subtotal: 0,
    tax: 0,
    total: 0,
    paidAmount: 0,
    paymentMethod: "Razorpay",
    project_email: "",
    transactionId: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const data = await getUserInvoices();
        const invoiceMap = new Map();

        if (Array.isArray(data)) {
          data.forEach((item) => {
            if (!invoiceMap.has(item.invoice_number)) {
              invoiceMap.set(item.invoice_number, {
                id: item.pay_id,
                invoiceNumber: item.invoice_number,
                project: item.project,
                subtotal: parseFloat(item.subtotal) || 0,
                tax: parseFloat(item.tax) || 0,
                total: parseFloat(item.total) || 0,
                issueDate: item.issue_date
                  ? new Date(item.issue_date).toLocaleDateString("en-IN")
                  : "",
                dueDate: item.duedate
                  ? new Date(item.duedate).toLocaleDateString("en-IN")
                  : "",
                paymentMethod: item.paymentmethod,
                project_email: item.project_email || "",
                status: item.status,
                transactionId: item.transactionid || "N/A",
                items: [],
              });
            }

            if (item.itemid) {
              invoiceMap.get(item.invoice_number).items.push({
                itemId: item.itemid,
                description: item.description,
                quantity: item.quantity,
                rate: parseFloat(item.rate) || 0,
                amount: parseFloat(item.amount) || 0,
              });
            }
          });
        }

        setPaymentHistory(Array.from(invoiceMap.values()));
      } catch (err) {
        setError("Failed to load invoices.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // 1. State for Search and Pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;

  const filteredData = useMemo(() => {
    return (paymentHistory || []).filter(
      (item) =>
        item.invoiceNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.project?.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [paymentHistory, searchQuery]);
  const paymentStats = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let totalPaid = 0;
    let totalPending = 0;
    let thisMonthTotal = 0;

    (paymentHistory || []).forEach((payment) => {
      const amount = payment.total || 0;

      if (payment.status === "Paid") {
        totalPaid += amount;
      } else {
        totalPending += amount;
      }

      // Check for current month
      if (payment.issueDate) {
        const [day, month, year] = payment.issueDate.split("/");
        const issueDate = new Date(year, month - 1, day);
        if (
          issueDate.getMonth() === currentMonth &&
          issueDate.getFullYear() === currentYear
        ) {
          thisMonthTotal += amount;
        }
      }
    });

    return [
      {
        label: "Total Paid",
        value: `₹${totalPaid.toLocaleString("en-IN")}`,
        icon: DollarSign,
        gradient: "from-success to-emerald-400",
      },
      {
        label: "Pending",
        value: `₹${totalPending.toLocaleString("en-IN")}`,
        icon: CreditCard,
        gradient: "from-warning to-orange-400",
      },
      {
        label: "This Month",
        value: `₹${thisMonthTotal.toLocaleString("en-IN")}`,
        icon: TrendingUp,
        gradient: "from-primary to-secondary",
      },
    ];
  }, [paymentHistory]);

  const totalPages = Math.ceil(filteredData.length / recordsPerPage);
  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = filteredData.slice(
    indexOfFirstRecord,
    indexOfLastRecord,
  );

  // Reset to page 1 when searching
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };
  // const handleInvoiceClick = (invoiceId) => {
  //   navigate(`/billing/${invoiceId}`);
  // };

  const handleSavePayment = async () => {
    try {
      const token = getToken();
      if (!token) {
        notify.error("You are not logged in. Please log in again.");
        return;
      }

      // This handler is for saving edits (Edit dialog). Ensure editingPayment is present.
      if (!editingPayment) {
        notify.error("No invoice selected for editing.");
        return;
      }

      if (!editingPayment.items || editingPayment.items.length === 0) {
        notify.error("Please add at least one item.");
        return;
      }

      const idToUpdate =
        editingPayment.pay_id ??
        editingPayment.id ??
        editingPayment.invoiceId ??
        editingPayment.payId;
      if (!idToUpdate) {
        notify.error("Unable to determine invoice id for update.");
        return;
      }

      const result = await updateInvoiceData(idToUpdate, editingPayment);

      notify.success(result?.message || "Invoice updated successfully!");
      setEditDialogOpen(false);
      // refresh list
      try {
        const data = await getUserInvoices();
        const invoiceMap = new Map();
        if (Array.isArray(data)) {
          data.forEach((item) => {
            if (!invoiceMap.has(item.invoice_number)) {
              invoiceMap.set(item.invoice_number, {
                id: item.pay_id,
                invoiceNumber: item.invoice_number,
                project: item.project,
                subtotal: parseFloat(item.subtotal) || 0,
                tax: parseFloat(item.tax) || 0,
                total: parseFloat(item.total) || 0,
                issueDate: item.issue_date
                  ? new Date(item.issue_date).toLocaleDateString("en-IN")
                  : "",
                dueDate: item.duedate
                  ? new Date(item.duedate).toLocaleDateString("en-IN")
                  : "",
                paymentMethod: item.paymentmethod,
                project_email: item.project_email || "",
                status: item.status,
                transactionId: item.transactionid || "N/A",
                items: [],
              });
            }

            if (item.itemid) {
              invoiceMap.get(item.invoice_number).items.push({
                itemId: item.itemid,
                description: item.description,
                quantity: item.quantity,
                rate: parseFloat(item.rate) || 0,
                amount: parseFloat(item.amount) || 0,
              });
            }
          });
        }
        setPaymentHistory(Array.from(invoiceMap.values()));
      } catch (e) {
        console.warn("Failed to refresh invoices after update:", e);
      }
    } catch (error) {
      console.error("Network Error:", error);
      notify.error(
        error.message || "Connection failed. Check the server and try again.",
      );
    }
  };

  const handleAddInvoice = async () => {
    try {
      // 1. Check if token exists
      const token = getToken();

      if (!token) {
        console.error("DEBUG: Token not found in storage");
        uiToast({
          title: "Not Logged In",
          description:
            "Your login session has expired or is missing. Please log in again.",
          variant: "destructive",
        });
        return;
      }
      const response = await createInvoice(newPayment);
      if (response.ok) {
        setAddDialogOpen(false);
        setNewPayment({
          issueDate: new Date().toISOString().split("T")[0],
          dueDate: "",
          project: "",
          status: "Pending",
          subtotal: 0,
          tax: 0,
          total: 0,
          paidAmount: 0,
          paymentMethod: "UPI",
          project_email: "",
          items: [{ description: "", quantity: 1, rate: 0, amount: 0 }],
        });

        uiToast({
          title: "Success",
          description: "Invoice saved successfully!",
        });
      } else if (response.status === 401 || response.status === 403) {
        uiToast({
          title: "Session Expired",
          description: "Invalid credentials. Please log in again.",
          variant: "destructive",
        });
      } else {
        const errorData = await response.json();
        uiToast({
          title: "Error",
          description: errorData.message || "Failed to save invoice",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Network/App Error:", error);
      uiToast({
        title: "Network Error",
        description: "Connection to server failed.",
        variant: "destructive",
      });
    }
  };

  const handleNewItemChange = (index, field, value) => {
    const updatedItems = [...newPayment.items];
    const item = { ...updatedItems[index] };
    if (field === "description") {
      item[field] = value;
    } else {
      item[field] = value;

      const qty = parseFloat(field === "quantity" ? value : item.quantity) || 0;
      const rate = parseFloat(field === "rate" ? value : item.rate) || 0;
      item.amount = qty * rate;
    }
    updatedItems[index] = item;
    const subtotal = updatedItems.reduce(
      (sum, i) => sum + (parseFloat(i.amount) || 0),
      0,
    );
    const tax = subtotal * 0.18;
    const total = subtotal + tax;

    setNewPayment({
      ...newPayment,
      items: updatedItems,
      subtotal: subtotal,
      tax: tax,
      total: total,
    });
  };

  const handleEditClick = async (paymentOrId) => {
    setEditingPayment({ ...paymentOrId, items: [...paymentOrId.items] });
    console.log("Edit clicked for:", paymentOrId);

    const idToFetch =
      typeof paymentOrId === "object" && paymentOrId !== null
        ? (paymentOrId.pay_id ??
          paymentOrId.id ??
          paymentOrId.invoiceId ??
          paymentOrId.payId)
        : paymentOrId;

    if (!idToFetch) {
      console.error("handleEditClick: missing invoice identifier", paymentOrId);
      notify.error(
        "Unable to open invoice editor: missing invoice identifier.",
      );
      return;
    }

    try {
      const fullInvoiceData = await getInvoiceById(idToFetch);
      setNewPayment(fullInvoiceData);
      setEditDialogOpen(true);
    } catch (err) {
      console.error("Edit loading failed:", err);
      notify.error("Could not load invoice items");
    }
  };

  const addNewItemToNew = () => {
    setNewPayment({
      ...newPayment,
      items: [
        ...newPayment.items,
        { description: "", quantity: 1, rate: 0, amount: 0 },
      ],
    });
  };

  const removeNewItem = (index) => {
    if (newPayment.items.length <= 1) return;
    const updatedItems = newPayment.items.filter((_, i) => i !== index);
    const subtotal = updatedItems.reduce((sum, item) => sum + item.amount, 0);
    const tax = subtotal * 0.18;
    const total = subtotal + tax;

    setNewPayment({
      ...newPayment,
      items: updatedItems,
      subtotal,
      tax,
      total,
    });
  };

  const handleItemChange = (index, field, value) => {
    if (!editingPayment) return;
    const updatedItems = [...editingPayment.items];
    const newValue =
      field === "quantity" || field === "rate" ? Number(value) : value;

    updatedItems[index] = {
      ...updatedItems[index],
      [field]: newValue,
    };
    if (field === "quantity" || field === "rate") {
      updatedItems[index].amount =
        (updatedItems[index].quantity || 0) * (updatedItems[index].rate || 0);
    }

    const subtotal = updatedItems.reduce(
      (sum, item) => sum + (item.amount || 0),
      0,
    );
    const tax = subtotal * 0.18;
    const total = subtotal + tax;
    setEditingPayment({
      ...editingPayment,
      items: updatedItems,
      subtotal: subtotal,
      tax: tax,
      total: total,
    });
  };

  const addNewItem = () => {
    if (!editingPayment) return;
    setEditingPayment({
      ...editingPayment,
      items: [
        ...editingPayment.items,
        { description: "", quantity: 1, rate: 0, amount: 0 },
      ],
    });
  };

  const removeItem = (index) => {
    if (!editingPayment || editingPayment.items.length <= 1) return;
    const updatedItems = editingPayment.items.filter((_, i) => i !== index);
    const subtotal = updatedItems.reduce((sum, item) => sum + item.amount, 0);
    const tax = subtotal * 0.18;
    const total = subtotal + tax;

    setEditingPayment({
      ...editingPayment,
      items: updatedItems,
      subtotal,
      tax,
      total,
    });
  };

  const handleDownloadPDF = (payment) => {
    const invoiceHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice ${payment.invoiceNumber}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
          .header { display: flex; justify-content: space-between; margin-bottom: 40px; }
          .company { font-size: 24px; font-weight: bold; color: #6366f1; }
          .invoice-title { font-size: 32px; color: #1f2937; margin-bottom: 10px; }
          .invoice-meta { color: #6b7280; }
          .section { margin: 30px 0; }
          .section-title { font-size: 14px; font-weight: bold; color: #6b7280; margin-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th { background: #f3f4f6; padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb; }
          td { padding: 12px; border-bottom: 1px solid #e5e7eb; }
          .totals { margin-top: 30px; text-align: right; }
          .totals-row { display: flex; justify-content: flex-end; margin: 5px 0; }
          .totals-label { width: 150px; color: #6b7280; }
          .totals-value { width: 100px; font-weight: bold; }
          .grand-total { font-size: 20px; color: #6366f1; border-top: 2px solid #e5e7eb; padding-top: 10px; margin-top: 10px; }
          .status { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; }
          .status-paid { background: #d1fae5; color: #059669; }
          .status-pending { background: #fef3c7; color: #d97706; }
          .payment-info { background: #f9fafb; padding: 20px; border-radius: 8px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="company">Your Company Name</div>
            <div class="invoice-meta">123 Business Street<br>City, State 12345<br>contact@company.com</div>
          </div>
          <div style="text-align: right;">
            <div class="invoice-title">INVOICE</div>
            <div class="invoice-meta">
              <strong>${payment.invoiceNumber}</strong><br>
              Issue Date: ${payment.issueDate}<br>
              Due Date: ${payment.dueDate}
            </div>
          </div>
        </div>
        
        <div class="section">
          <div class="section-title">BILL TO</div>
          <div><strong>Client Name</strong><br>Client Address<br>City, State 12345</div>
        </div>
        
        <div class="section">
          <div class="section-title">PROJECT</div>
          <div><strong>${payment.project}</strong></div>
          <span class="status ${
            payment.status === "Paid" ? "status-paid" : "status-pending"
          }">${payment.status}</span>
        </div>
        
        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th style="text-align: center;">Quantity</th>
              <th style="text-align: right;">Rate</th>
              <th style="text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${payment.items
              .map(
                (item) => `
              <tr>
                <td>${item.description}</td>
                <td style="text-align: center;">${item.quantity}</td>
                <td style="text-align: right;">₹${item.rate.toLocaleString(
                  "en-IN",
                )}</td>
                <td style="text-align: right;">₹${item.amount.toLocaleString(
                  "en-IN",
                )}</td>
              </tr>
            `,
              )
              .join("")}
          </tbody>
        </table>
        
        <div class="totals">
          <div class="totals-row">
            <span class="totals-label">Subtotal:</span>
            <span class="totals-value">₹${payment.subtotal.toLocaleString(
              "en-IN",
            )}</span>
          </div>
          <div class="totals-row">
            <span class="totals-label">Tax (18% GST):</span>
            <span class="totals-value">₹${payment.tax.toLocaleString(
              "en-IN",
            )}</span>
          </div>
          <div class="totals-row grand-total">
            <span class="totals-label">Total:</span>
            <span class="totals-value">₹${payment.total.toLocaleString(
              "en-IN",
            )}</span>
          </div>
          ${
            payment.paidAmount > 0
              ? `
          <div class="totals-row">
            <span class="totals-label">Paid Amount:</span>
            <span class="totals-value" style="color: #059669;">₹${payment.paidAmount.toLocaleString(
              "en-IN",
            )}</span>
          </div>
          `
              : ""
          }
        </div>
        
        ${
          payment.transactionId
            ? `
        <div class="payment-info">
          <div class="section-title">PAYMENT INFORMATION</div>
          <div><strong>Payment Method:</strong> ${payment.paymentMethod}</div>
          <div><strong>Transaction ID:</strong> ${payment.transactionId}</div>
        </div>
        `
            : ""
        }
        
        <div style="margin-top: 50px; text-align: center; color: #9ca3af; font-size: 12px;">
          Thank you for your business!
        </div>
      </body>
      </html>
    `;

    const blob = new Blob([invoiceHTML], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const printWindow = window.open(url, "_blank");
    if (printWindow) {
      printWindow.onload = () => {
        printWindow.print();
      };
    }

    uiToast({
      title: "Invoice Ready",
      description: "Use your browser's print dialog to save as PDF.",
    });
  };

  return (
    <div className="space-y-8">
      <ToastContainer />
      <div>
        <h1 className="text-3xl font-bold mb-2">Payments & Billing</h1>
        <p className="text-muted-foreground">
          View your payment history and manage invoices
        </p>
      </div>

      {/* Payment Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {paymentStats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {stat.label}
                  </p>
                  <p className="text-3xl font-bold">{stat.value}</p>
                </div>
                <div
                  className={`p-3 rounded-lg bg-gradient-to-br ${stat.gradient}`}
                >
                  <stat.icon className="h-6 w-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Payment History */}
      <Card>
        <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <CardTitle>Payment History</CardTitle>
            <CardDescription>
              Complete record of all your transactions
            </CardDescription>
          </div>

          <div className="flex flex-1 items-center justify-end gap-2 w-full md:w-auto">
            {/* Search Box */}
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search invoice or project..."
                className="pl-8"
                value={searchQuery}
                onChange={handleSearchChange}
              />
            </div>

            {user?.role === "admin" && (
              <Button
                className="bg-gradient-to-r from-primary to-secondary shrink-0"
                onClick={() => setAddDialogOpen(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Invoice
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Subtotal</TableHead>
                <TableHead>Tax (18% GST)</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentRecords.length > 0 ? (
                currentRecords.map((payment) => (
                  <TableRow key={payment.id || payment.invoiceNumber}>
                    <TableCell className="font-medium">
                      {payment.invoiceNumber}
                    </TableCell>
                    <TableCell>{payment.project}</TableCell>
                    <TableCell>
                      ₹{(payment.subtotal ?? 0).toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell>
                      ₹{(payment.tax ?? 0).toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="font-bold">
                      ₹{(payment.total ?? 0).toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell>{payment.issueDate}</TableCell>
                    <TableCell>{payment.dueDate}</TableCell>
                    <TableCell>{payment.paymentMethod}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          payment.status === "Paid" ? "default" : "secondary"
                        }
                        className={
                          payment.status === "Paid"
                            ? "bg-gradient-to-r from-green-500 to-emerald-400"
                            : "bg-gradient-to-r from-yellow-500 to-orange-400"
                        }
                      >
                        {payment.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {/* Only render the action buttons if the user is an admin */}
                      {user?.role === "admin" && (
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(payment)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadPDF(payment)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>

                          {payment.status === "Pending" && (
                            <Button
                              size="sm"
                              className="bg-gradient-to-r from-primary to-secondary"
                              onClick={() => handlePayNow(payment)}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          )}

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              handleInvoiceClick(payment.invoiceNumber)
                            }
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                        </div>
                      )}

                      {/* Optional: If client should see NOTHING, leave the else branch empty */}
                      {user?.role !== "admin" && (
                        <span className="text-muted-foreground text-xs italic">
                          View Only
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className="text-center py-10 text-muted-foreground"
                  >
                    No records found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {/* 4. Pagination Controls */}
          <div className="flex items-center justify-between px-2 py-4 border-t">
            <div className="text-sm text-muted-foreground">
              Showing {indexOfFirstRecord + 1} to{" "}
              {Math.min(indexOfLastRecord, filteredData.length)} of{" "}
              {filteredData.length} entries
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> Previous
              </Button>

              <div className="flex items-center gap-1 text-sm font-medium">
                Page {currentPage} of {totalPages || 1}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
                disabled={currentPage === totalPages || totalPages === 0}
              >
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      {/* <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button
              className="bg-gradient-to-r from-primary to-secondary hover:opacity-90"
              onClick={() =>
                window.open("https://dashboard.razorpay.com/", "_blank")
              }
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Razorpay Dashboard
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                paymentHistory.forEach((p) => handleDownloadPDF(p));
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Download All Invoices
            </Button>
          </div>
        </CardContent>
      </Card> */}

      {/* Edit Payment Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Edit Payment - {editingPayment?.invoiceNumber}
            </DialogTitle>
            <DialogDescription>
              Update payment details and line items
            </DialogDescription>
          </DialogHeader>

          {editingPayment && (
            <div className="space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label>Invoice Number</Label>
                  <Input
                    value={editingPayment.invoiceNumber}
                    onChange={(e) =>
                      setEditingPayment({
                        ...editingPayment,
                        invoiceNumber: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Issue Date</Label>
                  <Input
                    value={editingPayment.issueDate}
                    onChange={(e) =>
                      setEditingPayment({
                        ...editingPayment,
                        issueDate: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Due Date</Label>
                  <Input
                    value={editingPayment.dueDate}
                    onChange={(e) =>
                      setEditingPayment({
                        ...editingPayment,
                        dueDate: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={editingPayment.status}
                    onValueChange={(value) =>
                      setEditingPayment({ ...editingPayment, status: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Paid">Paid</SelectItem>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="Overdue">Overdue</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Project</Label>
                  <Input
                    value={editingPayment.project}
                    onChange={(e) =>
                      setEditingPayment({
                        ...editingPayment,
                        project: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label>Payment Method</Label>
                  <Select
                    value={editingPayment.paymentMethod}
                    onValueChange={(value) =>
                      setEditingPayment({
                        ...editingPayment,
                        paymentMethod: value,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Razorpay">Razorpay</SelectItem>
                      <SelectItem value="Bank Transfer">
                        Bank Transfer
                      </SelectItem>
                      <SelectItem value="UPI">UPI</SelectItem>
                      <SelectItem value="Credit Card">Credit Card</SelectItem>
                      <SelectItem value="Debit Card">Debit Card</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Transaction ID</Label>
                  <Input
                    value={editingPayment.transactionId}
                    onChange={(e) =>
                      setEditingPayment({
                        ...editingPayment,
                        transactionId: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Tax</Label>
                  <Input
                    type="number"
                    value={editingPayment.tax}
                    onChange={(e) =>
                      setEditingPayment({
                        ...editingPayment,
                        tax: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Project Email</Label>
                <Input
                  type="email"
                  placeholder="Enter Project Email"
                  value={editingPayment.project_email || ""}
                  onChange={(e) =>
                    setEditingPayment({
                      ...editingPayment,
                      project_email: e.target.value,
                    })
                  }
                />
              </div>

              {/* Line Items */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <Label className="text-lg font-semibold">Line Items</Label>
                  <Button variant="outline" size="sm" onClick={addNewItem}>
                    Add Item
                  </Button>
                </div>

                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[40%]">Description</TableHead>
                        <TableHead className="w-[15%]">Quantity</TableHead>
                        <TableHead className="w-[20%]">Rate (₹)</TableHead>
                        <TableHead className="w-[20%]">Amount (₹)</TableHead>
                        <TableHead className="w-[5%]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {editingPayment.items.map((item, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            <Input
                              value={item.description}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "description",
                                  e.target.value,
                                )
                              }
                              placeholder="Description"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={item.quantity}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "quantity",
                                  e.target.value,
                                )
                              }
                              min="1"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={item.rate}
                              onChange={(e) =>
                                handleItemChange(index, "rate", e.target.value)
                              }
                              min="0"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={item.amount.toLocaleString("en-IN")}
                              disabled
                              className="bg-muted"
                            />
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeItem(index)}
                              disabled={editingPayment.items.length <= 1}
                              className="text-destructive hover:text-destructive"
                            >
                              ×
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Totals */}
                <div className="flex flex-col items-end space-y-2 pt-4 border-t">
                  <div className="flex justify-between w-64">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <span className="font-medium">
                      ₹{editingPayment.subtotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between w-64">
                    <span className="text-muted-foreground">
                      Tax (18% GST):
                    </span>
                    <span className="font-medium">
                      ₹{editingPayment.tax.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between w-64 text-lg font-bold border-t pt-2">
                    <span>Total:</span>
                    <span className="text-primary">
                      ₹{editingPayment.total.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-to-r from-primary to-secondary"
              onClick={handleSavePayment}
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Invoice Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Invoice</DialogTitle>
            <DialogDescription>
              Create a new invoice with all details
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Issue Date Picker */}
              <div className="space-y-2 flex flex-col">
                <Label>Issue Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !newPayment.issueDate && "text-muted-foreground",
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {displayFormatDate(newPayment.issueDate)}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-2" align="start">
                    <Input
                      type="date"
                      value={safeFormatDate(newPayment.issueDate)}
                      onChange={(e) =>
                        setNewPayment({
                          ...newPayment,
                          issueDate: e.target.value
                            ? new Date(e.target.value)
                            : undefined,
                        })
                      }
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Due Date Picker */}
              <div className="space-y-2 flex flex-col">
                <Label>Due Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !newPayment.dueDate && "text-muted-foreground",
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {displayFormatDate(newPayment.dueDate)}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-2" align="start">
                    <Input
                      type="date"
                      value={safeFormatDate(newPayment.dueDate)}
                      onChange={(e) =>
                        setNewPayment({
                          ...newPayment,
                          dueDate: e.target.value
                            ? new Date(e.target.value)
                            : undefined,
                        })
                      }
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={newPayment.status}
                  onValueChange={(value) =>
                    setNewPayment({ ...newPayment, status: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Paid">Paid</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Overdue">Overdue</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Project</Label>
                <Input
                  value={newPayment.project}
                  onChange={(e) =>
                    setNewPayment({ ...newPayment, project: e.target.value })
                  }
                  placeholder="Project name"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Select
                  value={newPayment.paymentMethod}
                  onValueChange={(value) =>
                    setNewPayment({ ...newPayment, paymentMethod: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Razorpay">Razorpay</SelectItem>
                    <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    <SelectItem value="UPI">UPI</SelectItem>
                    <SelectItem value="Credit Card">Credit Card</SelectItem>
                    <SelectItem value="Debit Card">Debit Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Project Email</Label>
                <Input
                  type="email"
                  placeholder="Enter Project Email"
                  value={newPayment.project_email || ""}
                  onChange={(e) =>
                    setNewPayment({
                      ...newPayment,
                      project_email: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="text-lg font-semibold">Line Items</Label>
                <Button variant="outline" size="sm" onClick={addNewItemToNew}>
                  Add Item
                </Button>
              </div>

              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[40%]">Description</TableHead>
                      <TableHead className="w-[15%]">Qty</TableHead>
                      <TableHead className="w-[20%]">Rate (₹)</TableHead>
                      <TableHead className="w-[20%]">Amount (₹)</TableHead>
                      <TableHead className="w-[5%]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {newPayment.items.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Input
                            value={item.description}
                            onChange={(e) =>
                              handleNewItemChange(
                                index,
                                "description",
                                e.target.value,
                              )
                            }
                            placeholder="Description"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            value={item.quantity}
                            onChange={(e) =>
                              handleNewItemChange(
                                index,
                                "quantity",
                                e.target.value,
                              )
                            }
                            min="1"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            value={item.rate}
                            onChange={(e) =>
                              handleNewItemChange(index, "rate", e.target.value)
                            }
                            min="0"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            value={item.amount.toLocaleString("en-IN")}
                            readOnly
                            className="bg-muted"
                          />
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeNewItem(index)}
                            disabled={newPayment.items.length <= 1}
                            className="text-destructive hover:text-destructive"
                          >
                            ×
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Totals */}
              <div className="flex flex-col items-end space-y-2 pt-4 border-t">
                <div className="flex justify-between w-64">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">
                    ₹{newPayment.subtotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between w-64">
                  <span className="text-muted-foreground">Tax (18% GST):</span>
                  <span className="font-medium">
                    ₹{newPayment.tax.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between w-64 text-lg font-bold border-t pt-2">
                  <span>Total:</span>
                  <span className="text-primary">
                    ₹{newPayment.total.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 flex items-center gap-2"
              onClick={handleAddInvoice}
            >
              Save Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
