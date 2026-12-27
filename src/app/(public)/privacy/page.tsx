import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" intro="Kebijakan ini menjelaskan bagaimana HookRouter menangani data saat Anda menggunakan layanan kami." sections={[
    { title: "Data yang diproses", paragraphs: ["Kami dapat memproses data akun, informasi penggunaan API, log request, informasi billing, dan informasi teknis yang diperlukan untuk menyediakan, mengamankan, dan meningkatkan layanan.", "Kami tidak meminta atau menyimpan password pengguna di cookie aplikasi. Autentikasi dikelola melalui penyedia autentikasi yang terintegrasi."] },
    { title: "Penggunaan data", paragraphs: ["Data digunakan untuk menjalankan gateway, menghitung penggunaan dan biaya, mendeteksi penyalahgunaan, menyediakan dukungan, serta memenuhi kewajiban hukum."] },
    { title: "Cookie", paragraphs: ["Cookie esensial dapat digunakan tanpa persetujuan terpisah karena diperlukan untuk keamanan dan fungsi dasar. Cookie preferensi opsional, analitik, dan pemasaran hanya aktif setelah persetujuan Anda. Lihat Cookie Policy untuk detailnya."] },
    { title: "Kontak", paragraphs: ["Untuk pertanyaan privasi atau permintaan terkait data, silakan hubungi administrator HookRouter melalui kanal dukungan yang tersedia di aplikasi."] },
  ]} />;
}