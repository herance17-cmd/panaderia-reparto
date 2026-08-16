import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 p-6">
      <Image
        src="/logo-boutique-del-pan.png"
        alt="Boutique del Pan"
        width={260}
        height={76}
        priority
        className="mb-2"
      />
      <h1 className="text-lg font-semibold text-masa-700 text-center">
        Control de reparto
      </h1>
      <div className="flex flex-col gap-4 w-full max-w-xs">
        <Link
          href="/admin/login"
          className="btn-touch bg-masa-700 text-white"
        >
          Acceso Admin
        </Link>
        <Link
          href="/repartidor/login"
          className="btn-touch bg-masa-500 text-white"
        >
          Acceso Repartidor
        </Link>
      </div>
    </main>
  );
}
