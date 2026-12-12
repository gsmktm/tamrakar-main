import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { DemoBanner } from "@/components/DemoBanner";
export const metadata={title:"Jhuto.com — दाबी होइन। प्रमाण।",description:"Evidence-first public accountability and political-history research platform."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ne"><body><DemoBanner/><Header/>{children}<Footer/></body></html>}
