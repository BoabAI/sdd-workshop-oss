import { BRAND_NAME } from "@/lib/brand";
import Image from "next/image";

export function BrandMark() {
  return (
    <p className="inline-flex shrink-0 items-center gap-2">
      <Image
        src="/brand/logo.svg"
        alt=""
        width={70}
        height={91}
        priority
        className="h-8 w-auto"
      />
      <span className="text-base font-semibold tracking-tight">{BRAND_NAME}</span>
    </p>
  );
}
