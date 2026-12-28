// build-test-marker: kiểm tra chấm cập nhật đỏ/xanh
import { lazy, Suspense, useEffect, useRef } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth";
import { LanguageProvider } from "@/lib/i18n";
import { OnlineUsersProvider } from "@/lib/onlineUsers";
import { CallProvider } from "@/lib/call";
import UpdatePrompt from "@/components/UpdatePrompt";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useLanguage } from "@/lib/i18n";
import { Layout } from "@/components/Layout";
import Home from "./pages/Home";

const Businesses = lazy(() => import("./pages/Businesses"));
const BusinessDetail = lazy(() => import("./pages/BusinessDetail"));
const Offers = lazy(() => import("./pages/Offers"));
const Profile = lazy(() => import("./pages/Profile"));
const UserProfile = lazy(() => import("./pages/UserProfile"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const Admin = lazy(() => import("./pages/Admin"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Community = lazy(() => import("./pages/Community"));
const Guide = lazy(() => import("./pages/Guide"));
const MyReports = lazy(() => import("./pages/MyReports"));
const Questline = lazy(() => import("./pages/Questline"));
const Quet = lazy(() => import("./pages/Quet"));
const Terms = lazy(() => import("./pages/Terms"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const CookieThirdParty = lazy(() => import("./pages/CookieThirdParty"));
const GroupChat = lazy(() => import("./pages/GroupChat"));
const Rides = lazy(() => import("./pages/Rides"));
const AiAssistant = lazy(() => import("./pages/AiAssistant"));
const CallHistory = lazy(() => import("./pages/CallHistory"));
const NotFound = lazy(() => import("./pages/NotFound"));
const MessagesInbox = lazy(() => import("./pages/Messages").then(m => ({ default: m.MessagesInbox })));
const MessagesThread = lazy(() => import("./pages/Messages").then(m => ({ default: m.MessagesThread })));

function PageLoading() {
  const { t } = useLanguage();
  return <div role="status" className="min-h-[40vh] grid place-items-center text-sm text-muted-foreground" aria-live="polite">{t("common.loading")}</div>;
}

const OFFLINE_TOAST_ID = "app-offline-toast";

function NetworkStatusWatcher() {
  const online = useOnlineStatus();
  const wasOffline = useRef(false);
  const { t } = useLanguage();

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      toast.error(t("network.offline"), {
        id: OFFLINE_TOAST_ID,
        duration: Infinity,
        description: t("network.offlineDesc"),
      });
    } else {
      toast.dismiss(OFFLINE_TOAST_ID);
      if (wasOffline.current) {
        wasOffline.current = false;
        toast.success(t("network.online"), { duration: 2500 });
      }
    }
  }, [online, t]);

  return null;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LanguageProvider>
          <AuthProvider>
            <OnlineUsersProvider>
              <Toaster />
              <Sonner position="top-center" />
              <NetworkStatusWatcher />
              <BrowserRouter>
                <CallProvider>
                  <ScrollToTop />
                  <Suspense fallback={<PageLoading />}>
                  <Routes>
                    <Route path="/auth/login" element={<Login />} />
                    <Route path="/auth/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/dieu-khoan" element={<Terms />} />
                    <Route path="/chinh-sach-bao-mat" element={<PrivacyPolicy />} />
                    <Route path="/chinh-sach-cookie" element={<CookieThirdParty />} />
                    <Route element={<Layout />}>
                      <Route path="/" element={<Home />} />
                      <Route path="/kham-pha" element={<Businesses />} />
                      <Route path="/cong-dong" element={<Community />} />
                      <Route path="/dn/:id" element={<BusinessDetail />} />
                      <Route path="/uu-dai" element={<Offers />} />
                      <Route path="/ho-so" element={<Profile />} />
                      <Route path="/ho-so/:id" element={<UserProfile />} />
                      <Route path="/de-xuat" element={<Navigate to="/" replace />} />
                      <Route path="/thong-bao" element={<Notifications />} />
                      <Route path="/tin-nhan" element={<MessagesInbox />} />
                      <Route path="/tin-nhan/nhom/:gid" element={<GroupChat />} />
                      <Route path="/dua-don" element={<Rides />} />
                      <Route path="/tro-ly-ai" element={<AiAssistant />} />
                      <Route path="/tin-nhan/:id" element={<MessagesThread />} />
                      <Route path="/cuoc-goi" element={<CallHistory />} />
                      <Route path="/admin" element={<Admin />} />
                      <Route path="/huong-dan" element={<Guide />} />
                      <Route path="/bao-cao-cua-toi" element={<MyReports />} />
                      <Route path="/questline" element={<Questline />} />
                      <Route path="/quet" element={<Quet />} />
                    </Route>
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                  </Suspense>
                  <UpdatePrompt />
                </CallProvider>
              </BrowserRouter>
            </OnlineUsersProvider>
          </AuthProvider>
        </LanguageProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
