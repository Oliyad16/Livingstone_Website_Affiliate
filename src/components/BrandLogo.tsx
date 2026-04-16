import Image from "next/image";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
}

const sizes = {
  sm: 32,
  md: 48,
  lg: 80,
};

export function BrandLogo({ size = "md", showText = true, className = "" }: BrandLogoProps) {
  const px = sizes[size];

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <Image
        src="/logo-mark.png"
        alt="Living Stone Solutions"
        width={px}
        height={px}
        style={{ width: px, height: px }}
        className="rounded-full object-contain"
        priority
      />
      {showText && (
        <div>
          <div className="font-bold text-[#1a3a6b] leading-tight text-sm">
            Living Stone Solutions
          </div>
          <div className="text-[10px] text-gray-500 font-medium tracking-wide uppercase">
            Affiliate Channel
          </div>
        </div>
      )}
    </div>
  );
}
