// Auth.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Assume these are correctly located in the '../../api' path
import { signupUser, loginUser } from "../../api";

// --- Shadcn / UI Components (adjust import paths as per your project) ---
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";

// --- Icons ---
import { LogIn, UserPlus, Loader2 } from "lucide-react";

// --- Hooks / Contexts ---
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../hooks/use-toast";

// --- Validation Library ---
import { z } from "zod";

// ----------------------
// Validation Schemas
// ----------------------
const loginSchema = z.object({
  email: z.string().trim().email({ message: "Invalid email address" }).max(255),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" })
    .max(100),
  role: z.enum(["client", "admin"], { message: "Please select a valid role" }),
});

const signupSchema = z
  .object({
    email: z.string().trim().email({ message: "Invalid email address" }).max(255),
    password: z
      .string()
      .min(6, { message: "Password must be at least 6 characters" })
      .max(100),
    confirmPassword: z.string(),
    role: z.enum(["client", "admin"], { message: "Please select a valid role" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

// ----------------------
// Auth Component
// ----------------------
export default function Auth() {
  const navigate = useNavigate();
  const { isAuthenticated, login, signup } = useAuth();
  const { toast } = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
    role: "client",
  });
  const [loginErrors, setLoginErrors] = useState({});
  const [signupForm, setSignupForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    role: "client",
  });
  const [signupErrors, setSignupErrors] = useState({});
  useEffect(() => {
    if (isAuthenticated) {
      const savedUser = JSON.parse(localStorage.getItem("user") || "{}");
      navigate(savedUser?.role === "client" ? "/projects" : "/");
    }
  }, [isAuthenticated, navigate]);

  // ----------------------
  // Login Submit Handler
  // ----------------------
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginErrors({});

    let validatedData;
    try {
      validatedData = loginSchema.parse(loginForm);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = {};
        error.errors.forEach((err) => {
          if (err.path[0]) errors[err.path[0]] = err.message;
        });
        setLoginErrors(errors);
        return;
      }
    }

    setIsLoading(true);
    const result = await loginUser(
      validatedData.email,
      validatedData.password,
      validatedData.role
    );
    setIsLoading(false);

    if (result.success) {
      login(result.data.token, result.data.user);

      toast({
        title: "Login successful! 🚀",
        description: `Welcome back, ${result.data.user.role}!`,
      });
      const destination = result.data.user.role === "client" ? "/projects" : "/";
      navigate(destination);
    } else {
      toast({
        title: "Login failed",
        description: result.error || "Invalid credentials",
        variant: "destructive",
      });
    }
  };

  // ----------------------
  // Signup Submit Handler
  // ----------------------
  const handleSignup = async (e) => {
    e.preventDefault();
    setSignupErrors({});

    let validatedData;
    try {
      validatedData = signupSchema.parse(signupForm);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = {};
        error.errors.forEach((err) => {
          if (err.path[0]) errors[err.path[0]] = err.message;
        });
        setSignupErrors(errors);
        return;
      }
    }

    const { confirmPassword, ...dataToSend } = validatedData;

    setIsLoading(true);
    const result = await signupUser(
      dataToSend.email,
      dataToSend.password,
      dataToSend.role
    );
    setIsLoading(false);

    if (result.success) {
      signup(result.data.token, result.data.user);

      toast({
        title: "Signup successful! 🎉",
        description: `Welcome, ${result.data.user.role}!`,
      });
      const destination = result.data.user.role === "client" ? "/projects" : "/";
      navigate(destination);
    } else {
      toast({
        title: "Signup failed",
        description: result.error || "Could not create account.",
        variant: "destructive",
      });
    }
  };

  // ----------------------
  // JSX Render
  // ----------------------

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl">Authentication</CardTitle>
          <CardDescription>
            Log in or sign up to access the dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">
                <LogIn className="mr-2 h-4 w-4" /> Login
              </TabsTrigger>
              <TabsTrigger value="signup">
                <UserPlus className="mr-2 h-4 w-4" /> Sign Up
              </TabsTrigger>
            </TabsList>

            {/* --- Login Form --- */}
            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4 pt-4">
                {/* Email Input for Login */}
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="you@example.com"
                    value={loginForm.email}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, email: e.target.value })
                    }
                    required
                  />
                  {loginErrors.email && (
                    <p className="text-sm text-destructive">
                      {loginErrors.email}
                    </p>
                  )}
                </div>

                {/* Password Input for Login */}
                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="Enter your password"
                    value={loginForm.password}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, password: e.target.value })
                    }
                    required
                  />
                  {loginErrors.password && (
                    <p className="text-sm text-destructive">
                      {loginErrors.password}
                    </p>
                  )}
                </div>

                {/* Role Selection for Login */}
                <div className="space-y-2">
                  <Label htmlFor="login-role">Login As</Label>
                  <Select
                    value={loginForm.role}
                    onValueChange={(value) =>
                      setLoginForm({ ...loginForm, role: value })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="client">Client</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  {/* Role error display is kept here, though highly unlikely to show */}
                  {loginErrors.role && (
                    <p className="text-sm text-destructive">
                      {loginErrors.role}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Logging in...
                    </>
                  ) : (
                    <>
                      <LogIn className="mr-2 h-4 w-4" />
                      Login
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>

            {/* --- Sign Up Form --- */}
            <TabsContent value="signup">
              <form onSubmit={handleSignup} className="space-y-4 pt-4">
                {/* Email Input for Signup */}
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="newuser@example.com"
                    value={signupForm.email}
                    onChange={(e) =>
                      setSignupForm({ ...signupForm, email: e.target.value })
                    }
                    required
                  />
                  {signupErrors.email && (
                    <p className="text-sm text-destructive">
                      {signupErrors.email}
                    </p>
                  )}
                </div>

                {/* Password Input for Signup */}
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    placeholder="Min 6 characters"
                    value={signupForm.password}
                    onChange={(e) =>
                      setSignupForm({ ...signupForm, password: e.target.value })
                    }
                    required
                  />
                  {signupErrors.password && (
                    <p className="text-sm text-destructive">
                      {signupErrors.password}
                    </p>
                  )}
                </div>

                {/* Confirm Password Input for Signup */}
                <div className="space-y-2">
                  <Label htmlFor="signup-confirm-password">
                    Confirm Password
                  </Label>
                  <Input
                    id="signup-confirm-password"
                    type="password"
                    placeholder="Confirm your password"
                    value={signupForm.confirmPassword}
                    onChange={(e) =>
                      setSignupForm({
                        ...signupForm,
                        confirmPassword: e.target.value,
                      })
                    }
                    required
                  />
                  {signupErrors.confirmPassword && (
                    <p className="text-sm text-destructive">
                      {signupErrors.confirmPassword}
                    </p>
                  )}
                </div>

                {/* Role Selection for Signup */}
                <div className="space-y-2">
                  <Label htmlFor="signup-role">Sign Up As</Label>
                  <Select
                    value={signupForm.role}
                    onValueChange={(value) =>
                      setSignupForm({ ...signupForm, role: value })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="client">Client</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  {/* Role error display is kept here, though highly unlikely to show */}
                  {signupErrors.role && (
                    <p className="text-sm text-destructive">
                      {signupErrors.role}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      <UserPlus className="mr-2 h-4 w-4" />
                      Sign Up
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}