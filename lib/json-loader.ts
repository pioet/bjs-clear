import colorData from "@/data/color.json";
import lineData from "@/data/line.json";
import transferJson from "@/data/transfer.json";
import line1 from "@/data/detail/1号线.json";
import line2 from "@/data/detail/2号线.json";
import line3 from "@/data/detail/3号线.json";
import line4 from "@/data/detail/4号线.json";
import line5 from "@/data/detail/5号线.json";
import line6 from "@/data/detail/6号线.json";
import line7 from "@/data/detail/7号线.json";
import line8 from "@/data/detail/8号线.json";
import line9 from "@/data/detail/9号线.json";
import line10 from "@/data/detail/10号线.json";
import line11 from "@/data/detail/11号线.json";
import line12 from "@/data/detail/12号线.json";
import line13 from "@/data/detail/13号线.json";
import line14 from "@/data/detail/14号线.json";
import line15 from "@/data/detail/15号线.json";
import line16 from "@/data/detail/16号线.json";
import line17 from "@/data/detail/17号线.json";
import line18 from "@/data/detail/18号线.json";
import line19 from "@/data/detail/19号线.json";
import lineYizhuang from "@/data/detail/亦庄线.json";
import lineFangshan from "@/data/detail/房山线.json";
import lineChangping from "@/data/detail/昌平线.json";
import lineYanfang from "@/data/detail/燕房线.json";
import lineDaxing from "@/data/detail/大兴机场线.json";
import lineShoudu from "@/data/detail/首都机场线.json";

export type DoorFacilities = Partial<Record<string, string[]>>;

interface DirectionData {
  time: string[];
  arrival: number | string;
  side: string;
  doors: DoorFacilities;
}

export interface TomlLineData {
  line_name: string;
  carriage_num: number;
  door_num: number;
  directions: string[];
  stations: Array<{
    name: string;
    up?: DirectionData;
    down?: DirectionData;
  }>;
}

export const lineColors: Record<string, string> = colorData;
export const lineStations: Record<string, string[]> = lineData;
export const transferData: Record<string, string[]> = transferJson;

export const lineDetailData: Record<string, TomlLineData> = {
  "1号线": line1,
  "2号线": line2,
  "3号线": line3,
  "4号线": line4,
  "5号线": line5,
  "6号线": line6,
  "7号线": line7,
  "8号线": line8,
  "9号线": line9,
  "10号线": line10,
  "11号线": line11,
  "12号线": line12,
  "13号线": line13,
  "14号线": line14,
  "15号线": line15,
  "16号线": line16,
  "17号线": line17,
  "18号线": line18,
  "19号线": line19,
  "亦庄线": lineYizhuang,
  "房山线": lineFangshan,
  "昌平线": lineChangping,
  "燕房线": lineYanfang,
  "大兴机场线": lineDaxing,
  "首都机场线": lineShoudu,
};
