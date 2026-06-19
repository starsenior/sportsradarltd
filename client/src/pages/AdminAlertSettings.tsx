import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  ArrowLeft, 
  Loader2, 
  Mail, 
  Phone, 
  Plus, 
  Trash2, 
  Bell, 
  BellRing, 
  Shield, 
  ShieldAlert,
  CheckCircle,
  XCircle,
  Send,
  Settings,
  AlertTriangle,
  Info
} from 'lucide-react';
import { toast } from 'sonner';

export default function AdminAlertSettings() {
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const utils = trpc.useUtils();

  // Queries
  const { data: settings, isLoading } = trpc.alertSettings.get.useQuery();
  const { data: twilioStatus } = trpc.alertSettings.getTwilioStatus.useQuery();
  const { data: webhookStatus } = trpc.alertSettings.getWebhookStatus.useQuery();

  // Mutations
  const updateMutation = trpc.alertSettings.update.useMutation({
    onSuccess: () => {
      toast.success('Settings updated');
      utils.alertSettings.get.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const addEmailMutation = trpc.alertSettings.addEmailRecipient.useMutation({
    onSuccess: () => {
      toast.success('Email recipient added');
      setNewEmail('');
      utils.alertSettings.get.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const removeEmailMutation = trpc.alertSettings.removeEmailRecipient.useMutation({
    onSuccess: () => {
      toast.success('Email recipient removed');
      utils.alertSettings.get.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const addSmsMutation = trpc.alertSettings.addSmsRecipient.useMutation({
    onSuccess: () => {
      toast.success('SMS recipient added');
      setNewPhone('');
      utils.alertSettings.get.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const removeSmsMutation = trpc.alertSettings.removeSmsRecipient.useMutation({
    onSuccess: () => {
      toast.success('SMS recipient removed');
      utils.alertSettings.get.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const testEmailMutation = trpc.alertSettings.testEmailAlert.useMutation({
    onSuccess: (data) => toast.success(data.message),
    onError: (error) => toast.error(error.message),
  });

  const testSmsMutation = trpc.alertSettings.testSmsAlert.useMutation({
    onSuccess: (data) => toast.success(data.message),
    onError: (error) => toast.error(error.message),
  });

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <Button
        variant="ghost"
        onClick={() => window.history.back()}
        className="mb-4"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>

      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <BellRing className="h-8 w-8 text-orange-500" />
          Fraud Alert Settings
        </h1>
        <p className="text-muted-foreground">Configure notifications for flagged payments and fraud alerts</p>
      </div>

      {/* Webhook Status */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Square Webhook Status
          </CardTitle>
          <CardDescription>
            Webhooks receive real-time fraud alerts from Square for payments processed outside your website
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            {webhookStatus?.configured ? (
              <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
                <CheckCircle className="h-3 w-3 mr-1" />
                Configured
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Not Configured
              </Badge>
            )}
            <span className="text-sm text-muted-foreground">
              Endpoint: <code className="bg-muted px-1 rounded">{webhookStatus?.webhookUrl}</code>
            </span>
          </div>
          {!webhookStatus?.configured && (
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <Info className="h-4 w-4" />
                Setup Instructions
              </h4>
              <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
                <li>Go to Square Developer Dashboard → Webhooks</li>
                <li>Add endpoint: <code className="bg-background px-1 rounded">https://yourdomain.com/api/square/webhooks</code></li>
                <li>Subscribe to events: <code className="bg-background px-1 rounded">payment.created</code>, <code className="bg-background px-1 rounded">payment.updated</code></li>
                <li>Copy the webhook signature key</li>
                <li>Add <code className="bg-background px-1 rounded">SQUARE_WEBHOOK_SIGNATURE_KEY</code> to your environment variables</li>
              </ol>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Email Alerts */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Email Alerts
              </CardTitle>
              <CardDescription>
                Receive email notifications when payments are flagged for fraud
              </CardDescription>
            </div>
            <Switch
              checked={settings?.emailAlertsEnabled}
              onCheckedChange={(checked) => updateMutation.mutate({ emailAlertsEnabled: checked })}
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Email Recipients */}
          <div>
            <Label className="mb-2 block">Email Recipients</Label>
            <div className="flex flex-wrap gap-2 mb-3">
              {settings?.emailRecipients.map((email) => (
                <Badge key={email} variant="secondary" className="flex items-center gap-1">
                  {email}
                  <button
                    onClick={() => removeEmailMutation.mutate({ email })}
                    className="ml-1 hover:text-destructive"
                    disabled={settings.emailRecipients.length === 1}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                type="email"
                placeholder="Add email address"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="max-w-xs"
              />
              <Button
                size="sm"
                onClick={() => addEmailMutation.mutate({ email: newEmail })}
                disabled={!newEmail || addEmailMutation.isPending}
              >
                {addEmailMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add
              </Button>
            </div>
          </div>

          <Separator />

          {/* Test Email */}
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Test Email Alert</p>
              <p className="text-sm text-muted-foreground">Send a test notification to all recipients</p>
            </div>
            <Button
              variant="outline"
              onClick={() => testEmailMutation.mutate()}
              disabled={testEmailMutation.isPending || !settings?.emailAlertsEnabled}
            >
              {testEmailMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
              Send Test
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* SMS Alerts */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Phone className="h-5 w-5" />
                SMS Alerts
              </CardTitle>
              <CardDescription>
                Receive SMS notifications for HIGH risk payments (requires Twilio)
              </CardDescription>
            </div>
            <Switch
              checked={settings?.smsAlertsEnabled}
              onCheckedChange={(checked) => updateMutation.mutate({ smsAlertsEnabled: checked })}
              disabled={!twilioStatus?.configured}
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Twilio Status */}
          <div className="flex items-center gap-4">
            {twilioStatus?.configured ? (
              <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
                <CheckCircle className="h-3 w-3 mr-1" />
                Twilio Configured
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20">
                <XCircle className="h-3 w-3 mr-1" />
                Twilio Not Configured
              </Badge>
            )}
            {twilioStatus?.phoneNumber && (
              <span className="text-sm text-muted-foreground">
                From: {twilioStatus.phoneNumber}
              </span>
            )}
          </div>

          {!twilioStatus?.configured && (
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <Info className="h-4 w-4" />
                Twilio Setup Required
              </h4>
              <p className="text-sm text-muted-foreground mb-2">
                To enable SMS alerts, add the following environment variables:
              </p>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li><code className="bg-background px-1 rounded">TWILIO_ACCOUNT_SID</code></li>
                <li><code className="bg-background px-1 rounded">TWILIO_AUTH_TOKEN</code></li>
                <li><code className="bg-background px-1 rounded">TWILIO_PHONE_NUMBER</code></li>
              </ul>
            </div>
          )}

          {twilioStatus?.configured && (
            <>
              {/* SMS Recipients */}
              <div>
                <Label className="mb-2 block">SMS Recipients (E.164 format)</Label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {settings?.smsRecipients.map((phone) => (
                    <Badge key={phone} variant="secondary" className="flex items-center gap-1">
                      {phone}
                      <button
                        onClick={() => removeSmsMutation.mutate({ phone })}
                        className="ml-1 hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                  {settings?.smsRecipients.length === 0 && (
                    <span className="text-sm text-muted-foreground">No SMS recipients configured</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <Input
                    type="tel"
                    placeholder="+1234567890"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="max-w-xs"
                  />
                  <Button
                    size="sm"
                    onClick={() => addSmsMutation.mutate({ phone: newPhone })}
                    disabled={!newPhone || addSmsMutation.isPending}
                  >
                    {addSmsMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    Add
                  </Button>
                </div>
              </div>

              <Separator />

              {/* Test SMS */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Test SMS Alert</p>
                  <p className="text-sm text-muted-foreground">Send a test notification to all SMS recipients</p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => testSmsMutation.mutate()}
                  disabled={testSmsMutation.isPending || !settings?.smsAlertsEnabled || settings.smsRecipients.length === 0}
                >
                  {testSmsMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                  Send Test
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Alert Triggers */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Alert Triggers
          </CardTitle>
          <CardDescription>
            Configure which events trigger notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-orange-500" />
              <div>
                <p className="font-medium">Moderate Risk Payments</p>
                <p className="text-sm text-muted-foreground">Alert when Square flags a payment as moderate risk</p>
              </div>
            </div>
            <Switch
              checked={settings?.alertOnModerateRisk}
              onCheckedChange={(checked) => updateMutation.mutate({ alertOnModerateRisk: checked })}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ShieldAlert className="h-5 w-5 text-red-500" />
              <div>
                <p className="font-medium">High Risk Payments</p>
                <p className="text-sm text-muted-foreground">Alert when Square flags a payment as high risk</p>
              </div>
            </div>
            <Switch
              checked={settings?.alertOnHighRisk}
              onCheckedChange={(checked) => updateMutation.mutate({ alertOnHighRisk: checked })}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              <div>
                <p className="font-medium">Payment Holds</p>
                <p className="text-sm text-muted-foreground">Alert when Square holds funds for review</p>
              </div>
            </div>
            <Switch
              checked={settings?.alertOnPaymentHold}
              onCheckedChange={(checked) => updateMutation.mutate({ alertOnPaymentHold: checked })}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
