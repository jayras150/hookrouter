import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return <LegalPage title="Terms of Service" intro="Dengan menggunakan HookRouter, Anda menyetujui ketentuan layanan berikut." sections={[
    { title: "Penggunaan yang diperbolehkan", paragraphs: ["Anda wajib menggunakan layanan sesuai hukum yang berlaku dan tidak boleh menyalahgunakan gateway, mencoba mengakses akun atau data orang lain, mengirim konten ilegal, atau mengganggu ketersediaan layanan."] },
    { title: "Akun dan API key", paragraphs: ["Anda bertanggung jawab menjaga keamanan akun dan API key. Segera revoke atau rotate key jika terjadi dugaan kebocoran. HookRouter dapat membatasi atau menangguhkan akses jika ditemukan penyalahgunaan atau risiko keamanan."] },
    { title: "Billing", paragraphs: ["Penggunaan API dapat dikenakan biaya sesuai harga model dan informasi billing yang ditampilkan di aplikasi. Saldo dan biaya dapat berubah mengikuti konfigurasi model yang berlaku."] },
    { title: "Ketersediaan layanan", paragraphs: ["Layanan disediakan dengan upaya yang wajar. Gangguan upstream, proxy, pemeliharaan, atau kondisi di luar kendali kami dapat memengaruhi ketersediaan."] },
  ]} />;
}