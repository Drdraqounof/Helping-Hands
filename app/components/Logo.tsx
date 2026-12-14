import Image from "next/image";
import logo from "@/public/logo.png";

// Helping Hands Solutions logo (public/logo.png, transparent background).
// Size it with a height class, e.g. "h-16 w-auto".
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <Image
      src={logo}
      alt="Helping Hands Solutions logo"
      className={className}
      loading="eager"
      sizes="160px"
    />
  );
}
