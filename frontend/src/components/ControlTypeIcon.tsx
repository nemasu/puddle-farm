import Image from "next/image";
import classic from "../../public/controls/Classic.png";
import nexus from "../../public/controls/Nexus.png";

export function ControlTypeIcon({
  control,
  label,
}: {
  control: number | null | undefined;
  label?: string;
}) {
  if (control !== 0 && control !== 1) return null;
  const name = control === 0 ? "Classic" : "Nexus";
  const description = label ? `${label} · ${name}` : name;
  return (
    <Image
      src={control === 0 ? classic : nexus}
      alt={description}
      title={description}
      width={18}
      height={18}
      unoptimized
      style={{ flex: "none", verticalAlign: "middle" }}
    />
  );
}
