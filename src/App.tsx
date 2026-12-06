import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { AdminProvider, useAdmin } from "@/hooks/useAdmin";
import { ThemeProvider } from "@/hooks/useTheme";
import { LanguageProvider } from "@/hooks/useLanguage";
import { MiniPlayerProvider } from "@/hooks/useMiniPlayer";
import { PlayQueueProvider } from "@/hooks/usePlayQueue";
import { MusicPlayerProvider } from "@/hooks/useMusicPlayer";
import { MusicPlayerBar } from "@/components/music/MusicPlayerBar";
import { MiniPlayer } from "@/components/MiniPlayer";
import Index from "./pages/Index";
import WatchPage from "./pages/WatchPage";
import LiveWatchPage from "./pages/LiveWatchPage";
import MoviesPage from "./pages/MoviesPage";
import LivePage from "./pages/LivePage";
import LiveStudioPage from "./pages/LiveStudioPage";
import SoniHomePage from "./pages/soni/SoniHomePage";
import SoniWatchPage from "./pages/soni/SoniWatchPage";
import SoniProgramsPage from "./pages/soni/SoniProgramsPage";
import SoniSchedulePage from "./pages/soni/SoniSchedulePage";
import SoniAboutPage from "./pages/soni/SoniAboutPage";
import SoniLiveAdmin from "./pages/admin/SoniLiveAdmin";
import MusicPage from "./pages/MusicPage";
import ProfilePage from "./pages/ProfilePage";
import EditProfilePage from "./pages/EditProfilePage";
import WatchHistoryPage from "./pages/WatchHistoryPage";
import FavoritesPage from "./pages/FavoritesPage";
import DownloadsPage from "./pages/DownloadsPage";
import NotificationsPage from "./pages/NotificationsPage";
import SettingsPage from "./pages/SettingsPage";
import AuthPage from "./pages/AuthPage";
import SearchPage from "./pages/SearchPage";
import SoniTVPage from "./pages/SoniTVPage";
import ReligionPage from "./pages/ReligionPage";
import LearnSoninkePage from "./pages/LearnSoninkePage";
import CourseDetailPage from "./pages/CourseDetailPage";
import MyCoursesPage from "./pages/MyCoursesPage";
import ChannelPage from "./pages/ChannelPage";
import MyChannelPage from "./pages/MyChannelPage";
import MyChannelUploadsPage from "./pages/MyChannelUploadsPage";
import CoursesManagement from "./pages/admin/CoursesManagement";
import DonatePage from "./pages/DonatePage";
import DonationSuccessPage from "./pages/DonationSuccessPage";
import HelpCenterPage from "./pages/HelpCenterPage";
import TermsOfServicePage from "./pages/TermsOfServicePage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import NotFound from "./pages/NotFound";
import OAuthConsent from "./pages/OAuthConsent";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ContentManagement from "./pages/admin/ContentManagement";
import ReligionManagement from "./pages/admin/ReligionManagement";
import LiveTVManagement from "./pages/admin/LiveTVManagement";
import CommunityPage from "./pages/CommunityPage";
import CommunityManagement from "./pages/admin/CommunityManagement";
import SoniTVSettings from "./pages/admin/SoniTVSettings";
import LearnSoninkeSettings from "./pages/admin/LearnSoninkeSettings";
import UserManagement from "./pages/admin/UserManagement";
import CategoryManagement from "./pages/admin/CategoryManagement";
import CommentModeration from "./pages/admin/CommentModeration";
import Monetization from "./pages/admin/Monetization";
import Analytics from "./pages/admin/Analytics";
import Notifications from "./pages/admin/Notifications";
import AppSettings from "./pages/admin/AppSettings";
import AdBannerManagement from "./pages/admin/AdBannerManagement";
import YouTubeManagement from "./pages/admin/YouTubeManagement";
import DonationManagement from "./pages/admin/DonationManagement";
import MusicSettings from "./pages/admin/MusicSettings";
import HeroSlidesAdmin from "./pages/admin/HeroSlidesAdmin";
import HomeLayoutAdmin from "./pages/admin/HomeLayoutAdmin";
import WebsiteManagement from "./pages/admin/WebsiteManagement";
import BrowsePage from "./pages/BrowsePage";
import TVPage from "./pages/TVPage";
import TVWatchPage from "./pages/TVWatchPage";

const queryClient = new QueryClient();

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: adminLoading } = useAdmin();

  if (authLoading || adminLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><p>Loading...</p></div>;
  }

  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <AdminProvider>
            <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <MiniPlayerProvider>
            <PlayQueueProvider>
            <MusicPlayerProvider>
            <MiniPlayer />
            <MusicPlayerBar />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/watch/:id" element={<WatchPage />} />
              <Route path="/live/studio" element={<LiveStudioPage />} />
              <Route path="/live/:id" element={<LiveWatchPage />} />
              <Route path="/tv" element={<TVPage />} />
              <Route path="/tv/watch/:id" element={<TVWatchPage />} />
              <Route path="/tv/live/:id" element={<TVWatchPage live />} />
              <Route path="/soni-tv" element={<SoniTVPage />} />
              <Route path="/movies" element={<MoviesPage />} />
              <Route path="/live" element={<LivePage />} />
              <Route path="/soni-live" element={<SoniHomePage />} />
              <Route path="/soni-live/watch" element={<SoniWatchPage />} />
              <Route path="/soni-live/programs" element={<SoniProgramsPage />} />
              <Route path="/soni-live/schedule" element={<SoniSchedulePage />} />
              <Route path="/soni-live/about" element={<SoniAboutPage />} />
              <Route path="/music" element={<MusicPage />} />
              <Route path="/religion" element={<ReligionPage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="/learn-soninke" element={<LearnSoninkePage />} />
              <Route path="/learn-soninke/course/:id" element={<CourseDetailPage />} />
              <Route path="/my-courses" element={<MyCoursesPage />} />
              <Route path="/my-channel" element={<MyChannelPage />} />
              <Route path="/my-channel/uploads" element={<MyChannelUploadsPage />} />
              <Route path="/channel/:handle" element={<ChannelPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/profile/edit" element={<EditProfilePage />} />
              <Route path="/history" element={<WatchHistoryPage />} />
              <Route path="/favorites" element={<FavoritesPage />} />
              <Route path="/downloads" element={<DownloadsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/donate" element={<DonatePage />} />
              <Route path="/donation-success" element={<DonationSuccessPage />} />
              <Route path="/help" element={<HelpCenterPage />} />
              <Route path="/terms" element={<TermsOfServicePage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              
              {/* Admin Routes */}
              <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
              <Route path="/browse/:id" element={<BrowsePage />} />
              <Route path="/admin/content" element={<AdminRoute><ContentManagement /></AdminRoute>} />
              <Route path="/admin/religion" element={<AdminRoute><ReligionManagement /></AdminRoute>} />
              <Route path="/admin/live" element={<AdminRoute><LiveTVManagement /></AdminRoute>} />
              <Route path="/admin/soni-live" element={<AdminRoute><SoniLiveAdmin /></AdminRoute>} />
              <Route path="/admin/soni-tv" element={<AdminRoute><SoniTVSettings /></AdminRoute>} />
              <Route path="/admin/learn-soninke" element={<AdminRoute><LearnSoninkeSettings /></AdminRoute>} />
              <Route path="/admin/courses" element={<AdminRoute><CoursesManagement /></AdminRoute>} />
              <Route path="/admin/users" element={<AdminRoute><UserManagement /></AdminRoute>} />
              <Route path="/admin/categories" element={<AdminRoute><CategoryManagement /></AdminRoute>} />
              <Route path="/admin/comments" element={<AdminRoute><CommentModeration /></AdminRoute>} />
              <Route path="/admin/monetization" element={<AdminRoute><Monetization /></AdminRoute>} />
              <Route path="/admin/analytics" element={<AdminRoute><Analytics /></AdminRoute>} />
              <Route path="/admin/notifications" element={<AdminRoute><Notifications /></AdminRoute>} />
              <Route path="/admin/settings" element={<AdminRoute><AppSettings /></AdminRoute>} />
              <Route path="/admin/ad-banner" element={<AdminRoute><AdBannerManagement /></AdminRoute>} />
              <Route path="/admin/community" element={<AdminRoute><CommunityManagement /></AdminRoute>} />
              <Route path="/admin/youtube" element={<AdminRoute><YouTubeManagement /></AdminRoute>} />
              <Route path="/admin/websites" element={<AdminRoute><WebsiteManagement /></AdminRoute>} />
              <Route path="/admin/hero" element={<AdminRoute><HeroSlidesAdmin /></AdminRoute>} />
              <Route path="/admin/home-layout" element={<AdminRoute><HomeLayoutAdmin /></AdminRoute>} />
              <Route path="/admin/music" element={<AdminRoute><MusicSettings /></AdminRoute>} />
              <Route path="/admin/donations" element={<AdminRoute><DonationManagement /></AdminRoute>} />
              
              <Route path="*" element={<NotFound />} />
            </Routes>
            </MusicPlayerProvider>
            </PlayQueueProvider>
            </MiniPlayerProvider>
          </BrowserRouter>
            </TooltipProvider>
          </AdminProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
