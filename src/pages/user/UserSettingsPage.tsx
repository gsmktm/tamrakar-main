import { ProfileCenter } from "@/components/profile/ProfileCenter";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AccountNav } from "@/components/marketplace/AccountNav";
import { SEO } from "@/components/common/SEO";

export default function UserSettingsPage() {
  return (
    <>
      <SEO title="Account Settings" url="/user/settings" noindex />
      <Header />
      <AccountNav />
      <main className="container mx-auto py-8">
        <ProfileCenter defaultTab="security" />
      </main>
      <Footer />
    </>
  );
}
