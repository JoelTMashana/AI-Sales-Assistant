import { brandConfig } from "@/config/brand-config";
import { ClientPortalCore } from "./client-portal-core";

export default function DemoPortalPage() {
  return <ClientPortalCore storeId={brandConfig.storeId} />;
}
