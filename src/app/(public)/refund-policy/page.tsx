import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Refund Policy" };

export default function RefundPolicyPage() {
  return <LegalPage title="Refund Policy" intro="Kredit dan pembayaran HookRouter tidak dapat dikembalikan (non-refundable)." sections={[
    { title: "Kebijakan non-refundable", paragraphs: ["Semua pembelian kredit, top-up, dan pembayaran layanan yang telah berhasil diproses bersifat final dan tidak dapat direfund atau ditukar dengan uang tunai.", "Sebelum melakukan pembayaran, pastikan akun, nominal, dan metode pembayaran sudah benar. Kami menyarankan pengguna mencoba layanan dan memeriksa harga model terlebih dahulu."] },
    { title: "Kesalahan pembayaran", paragraphs: ["Jika terjadi pembayaran ganda, transaksi tidak dikenali, atau masalah teknis pada status pembayaran, hubungi dukungan dengan menyertakan ID transaksi. Permintaan tersebut akan ditinjau sebagai investigasi transaksi, bukan jaminan refund."] },
    { title: "Saldo dan penggunaan", paragraphs: ["Kredit digunakan untuk biaya pemakaian API sesuai tarif yang berlaku. Saldo yang sudah masuk tidak dapat ditarik kembali, dipindahtangankan, atau diuangkan."] },
    { title: "Perselisihan transaksi", paragraphs: ["Untuk masalah transaksi, hubungi dukungan terlebih dahulu sebelum mengajukan sengketa kepada penyedia pembayaran. Kami akan memeriksa catatan pembayaran dan status akun berdasarkan informasi yang diberikan."] },
  ]} />;
}