import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell, LinkShell, MarketingShell } from "./components/Shell";
import { Account } from "./pages/Account";
import { Collect } from "./pages/Collect";
import { DocsAnomaPay, DocsHome, DocsLayout, DocsPrivacy } from "./pages/Docs";
import { GroupDetail, GroupEditor, Groups } from "./pages/Groups";
import { Landing } from "./pages/Landing";
import { Overview } from "./pages/Overview";
import { Settle } from "./pages/Settle";
import { SplitDetail, SplitEditor, Splits } from "./pages/Splits";
import { Visibility } from "./pages/Visibility";
import { QuantaProvider } from "./state/QuantaProvider";

export default function App() {
  return (
    <QuantaProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MarketingShell />}>
            <Route path="/" element={<Landing />} />
            <Route path="/docs" element={<DocsLayout />}>
              <Route index element={<DocsHome />} />
              <Route path="privacy" element={<DocsPrivacy />} />
              <Route path="anomapay" element={<DocsAnomaPay />} />
            </Route>
          </Route>
          <Route element={<LinkShell />}>
            <Route path="/collect/:id" element={<Collect />} />
            <Route path="/settle/:id" element={<Settle />} />
          </Route>
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Overview />} />
            <Route path="account" element={<Account />} />
            <Route path="splits" element={<Splits />} />
            <Route path="splits/new" element={<SplitEditor />} />
            <Route path="splits/:id" element={<SplitDetail />} />
            <Route path="groups" element={<Groups />} />
            <Route path="groups/new" element={<GroupEditor />} />
            <Route path="groups/:id" element={<GroupDetail />} />
            <Route path="visibility" element={<Visibility />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QuantaProvider>
  );
}
