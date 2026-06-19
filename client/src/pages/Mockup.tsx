import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  FileText, 
  Users, 
  Briefcase, 
  MessageSquare, 
  HelpCircle, 
  BookOpen, 
  Package,
  Search,
  Key,
  DollarSign,
  Video,
  BarChart3,
  Star,
  UserCog,
  TrendingUp,
  MessageCircle,
  Settings,
  Cloud,
  Activity
} from "lucide-react";

export default function Mockup() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="container max-w-7xl">
        <h1 className="text-4xl font-bold text-slate-900 mb-8 text-center">
          SPORTS RADAR LTD - ADMIN PANEL
        </h1>

        <Card className="bg-white shadow-lg p-8">
          {/* CONTENT MANAGEMENT */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">CONTENT MANAGEMENT</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <FileText className="w-4 h-4" />
                Application Notes
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <Users className="w-4 h-4" />
                Sports/Apps
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <Briefcase className="w-4 h-4" />
                Case Studies
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <MessageSquare className="w-4 h-4" />
                Blog
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <HelpCircle className="w-4 h-4" />
                FAQ Manager
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <BookOpen className="w-4 h-4" />
                Documentation
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <Package className="w-4 h-4" />
                Products
              </Button>
            </div>
          </div>

          {/* SEO & MARKETING */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                <Search className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">SEO & MARKETING</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <Search className="w-4 h-4" />
                SEO Manager
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <Key className="w-4 h-4" />
                Keywords
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <DollarSign className="w-4 h-4" />
                Social Media
              </Button>
            </div>
          </div>

          {/* ANALYTICS & REPORTS */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">ANALYTICS & REPORTS</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <Video className="w-4 h-4" />
                Video Analytics
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <BarChart3 className="w-4 h-4" />
                Analytics
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <Star className="w-4 h-4" />
                Reviews
              </Button>
            </div>
          </div>

          {/* KEYWORD BUILDING */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-slate-600 rounded-lg flex items-center justify-center">
                <Key className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">KEYWORD BUILDING</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <UserCog className="w-4 h-4" />
                User Manager
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <TrendingUp className="w-4 h-4" />
                Analytics
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <MessageCircle className="w-4 h-4" />
                Commentation
              </Button>
            </div>
          </div>

          {/* SYSTEM & SETTINGS */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-slate-700 rounded-lg flex items-center justify-center">
                <Settings className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">SYSTEM & SETTINGS</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <Users className="w-4 h-4" />
                User Management
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <Cloud className="w-4 h-4" />
                Backups
              </Button>
              <Button variant="outline" className="gap-2 px-4 py-2 h-auto text-sm">
                <Activity className="w-4 h-4" />
                Activity Log
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
