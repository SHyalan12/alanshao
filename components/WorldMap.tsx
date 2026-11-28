"use client";

import { useRef, useState } from "react";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { useLanguage } from "@/components/LanguageContext";
import { content } from "@/lib/content";
import { useTheme } from "@/lib/useTheme";

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

const COUNTRY_NAMES: Record<string, string> = {
  "004": "Afghanistan", "008": "Albania", "012": "Algeria", "024": "Angola",
  "032": "Argentina", "036": "Australia", "040": "Austria", "050": "Bangladesh",
  "056": "Belgium", "064": "Bhutan", "068": "Bolivia", "072": "Botswana",
  "070": "Bosnia and Herzegovina", "076": "Brazil", "100": "Bulgaria",
  "104": "Myanmar", "112": "Belarus", "116": "Cambodia", "120": "Cameroon",
  "124": "Canada", "144": "Sri Lanka", "152": "Chile", "156": "China",
  "158": "China", "170": "Colombia", "178": "Congo", "180": "DR Congo",
  "188": "Costa Rica", "191": "Croatia", "192": "Cuba", "203": "Czech Republic",
  "208": "Denmark", "214": "Dominican Republic", "218": "Ecuador", "231": "Ethiopia",
  "233": "Estonia", "246": "Finland", "250": "France", "266": "Gabon",
  "276": "Germany", "288": "Ghana", "300": "Greece", "320": "Guatemala",
  "324": "Guinea", "332": "Haiti", "340": "Honduras", "348": "Hungary",
  "352": "Iceland", "356": "India", "360": "Indonesia", "364": "Iran",
  "368": "Iraq", "372": "Ireland", "376": "Israel", "380": "Italy",
  "384": "Ivory Coast", "388": "Jamaica", "392": "Japan", "398": "Kazakhstan",
  "400": "Jordan", "404": "Kenya", "408": "North Korea", "410": "South Korea",
  "414": "Kuwait", "418": "Laos", "422": "Lebanon", "428": "Latvia",
  "430": "Liberia", "434": "Libya", "440": "Lithuania", "458": "Malaysia",
  "462": "Maldives", "466": "Mali", "478": "Mauritania", "484": "Mexico",
  "496": "Mongolia", "498": "Moldova", "499": "Montenegro", "504": "Morocco",
  "508": "Mozambique", "516": "Namibia", "524": "Nepal", "528": "Netherlands",
  "554": "New Zealand", "558": "Nicaragua", "562": "Niger", "566": "Nigeria",
  "578": "Norway", "586": "Pakistan", "591": "Panama", "598": "Papua New Guinea",
  "600": "Paraguay", "604": "Peru", "608": "Philippines", "616": "Poland",
  "620": "Portugal", "634": "Qatar", "642": "Romania", "643": "Russia",
  "682": "Saudi Arabia", "686": "Senegal", "688": "Serbia", "702": "Singapore",
  "703": "Slovakia", "704": "Vietnam", "706": "Somalia", "710": "South Africa",
  "716": "Zimbabwe", "724": "Spain", "728": "South Sudan", "729": "Sudan",
  "752": "Sweden", "756": "Switzerland", "762": "Tajikistan", "764": "Thailand",
  "784": "United Arab Emirates", "788": "Tunisia", "792": "Turkey",
  "800": "Uganda", "804": "Ukraine", "807": "North Macedonia",
  "818": "Egypt", "826": "United Kingdom", "834": "Tanzania", "840": "United States",
  "854": "Burkina Faso", "858": "Uruguay", "860": "Uzbekistan", "862": "Venezuela",
  "887": "Yemen", "894": "Zambia",
};

// ISO 3166-1 numeric codes
const VISITED = new Set([
  "156", "158", "392", "410", "764", "462", "458",
  "724", "250", "784", "840", "124", "608", "360", "188",
  "170", // Colombia
  "826", // UK
  "818", // Egypt
  "276", // Germany
  "040", // Austria
  "036", // Australia
]);

const WISHLIST = new Set([
  "380", // Italy
  "704", // Vietnam
  "702", // Singapore
  "484", // Mexico
  "756", // Switzerland
]);

const COUNTRY_NAMES_ZH: Record<string, string> = {
  "004": "阿富汗", "008": "阿尔巴尼亚", "012": "阿尔及利亚", "024": "安哥拉",
  "032": "阿根廷", "036": "澳大利亚", "040": "奥地利", "050": "孟加拉国",
  "056": "比利时", "064": "不丹", "068": "玻利维亚", "072": "博茨瓦纳",
  "070": "波黑", "076": "巴西", "100": "保加利亚", "104": "缅甸",
  "112": "白俄罗斯", "116": "柬埔寨", "120": "喀麦隆", "124": "加拿大",
  "144": "斯里兰卡", "152": "智利", "156": "中国", "158": "中国",
  "170": "哥伦比亚", "178": "刚果", "180": "刚果民主共和国", "188": "哥斯达黎加",
  "191": "克罗地亚", "192": "古巴", "203": "捷克", "208": "丹麦",
  "214": "多米尼加", "218": "厄瓜多尔", "231": "埃塞俄比亚", "233": "爱沙尼亚",
  "246": "芬兰", "250": "法国", "266": "加蓬", "276": "德国",
  "288": "加纳", "300": "希腊", "320": "危地马拉", "324": "几内亚",
  "332": "海地", "340": "洪都拉斯", "348": "匈牙利", "352": "冰岛",
  "356": "印度", "360": "印度尼西亚", "364": "伊朗", "368": "伊拉克",
  "372": "爱尔兰", "376": "以色列", "380": "意大利", "384": "科特迪瓦",
  "388": "牙买加", "392": "日本", "398": "哈萨克斯坦", "400": "约旦",
  "404": "肯尼亚", "408": "朝鲜", "410": "韩国", "414": "科威特",
  "418": "老挝", "422": "黎巴嫩", "428": "拉脱维亚", "430": "利比里亚",
  "434": "利比亚", "440": "立陶宛", "458": "马来西亚", "462": "马尔代夫",
  "466": "马里", "478": "毛里塔尼亚", "484": "墨西哥", "496": "蒙古",
  "498": "摩尔多瓦", "499": "黑山", "504": "摩洛哥", "508": "莫桑比克",
  "516": "纳米比亚", "524": "尼泊尔", "528": "荷兰", "554": "新西兰",
  "558": "尼加拉瓜", "562": "尼日尔", "566": "尼日利亚", "578": "挪威",
  "586": "巴基斯坦", "591": "巴拿马", "598": "巴布亚新几内亚", "600": "巴拉圭",
  "604": "秘鲁", "608": "菲律宾", "616": "波兰", "620": "葡萄牙",
  "634": "卡塔尔", "642": "罗马尼亚", "643": "俄罗斯", "682": "沙特阿拉伯",
  "686": "塞内加尔", "688": "塞尔维亚", "702": "新加坡", "703": "斯洛伐克",
  "704": "越南", "706": "索马里", "710": "南非", "716": "津巴布韦",
  "724": "西班牙", "728": "南苏丹", "729": "苏丹", "752": "瑞典",
  "756": "瑞士", "762": "塔吉克斯坦", "764": "泰国", "784": "阿联酋",
  "788": "突尼斯", "792": "土耳其", "800": "乌干达", "804": "乌克兰",
  "807": "北马其顿", "818": "埃及", "826": "英国", "834": "坦桑尼亚",
  "840": "美国", "854": "布基纳法索", "858": "乌拉圭", "860": "乌兹别克斯坦",
  "862": "委内瑞拉", "887": "也门", "894": "赞比亚",
};

// Countries that should highlight together as one region
const MERGED_REGIONS: Record<string, string> = {
  "156": "china-group",
  "158": "china-group",
};

// Night mode keeps "not yet" countries subdued so the visited ones still stand out
const MAP_COLORS = {
  light: {
    visited: "#7a0028", visitedHover: "#9a0038",
    wishlist: "#f59e0b", wishlistHover: "#d97706",
    notYet: "#003278", notYetHover: "#004090",
    border: "#ffffff",
  },
  dark: {
    visited: "#d97a96", visitedHover: "#e899b0",
    wishlist: "#f59e0b", wishlistHover: "#fbbf24",
    notYet: "#34507f", notYetHover: "#46659a",
    border: "#15161a", // same as --color-night
  },
};

export default function WorldMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<{ name: string; x: number; y: number } | null>(null);
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);
  const { lang } = useLanguage();
  const t = content[lang].life;
  const colors = MAP_COLORS[useTheme()];

  const handleMouseMove = (name: string, e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltip({ name, x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div ref={containerRef} className="w-full relative rounded-lg overflow-hidden">
      {tooltip && (
        <div
          className="absolute z-10 px-2 py-1 text-xs text-white bg-gray-900/80 dark:text-gray-900 dark:bg-gray-100/90 rounded pointer-events-none whitespace-nowrap"
          style={{ left: tooltip.x + 10, top: tooltip.y - 30 }}
        >
          {tooltip.name}
        </div>
      )}

      <ComposableMap
        projection="geoNaturalEarth1"
        projectionConfig={{ scale: 165, center: [0, 10] }}
        style={{ width: "100%", height: "auto", background: "transparent", marginBottom: "-16px" }}
      >
        <Geographies geography={GEO_URL}>
          {({ geographies }: { geographies: { rsmKey: string; id?: string | number }[] }) =>
            geographies.map((geo) => {
              const id = String(geo.id ?? "").padStart(3, "0");
              if (id === "010") return null;
              const visited = VISITED.has(id);
              const wishlist = WISHLIST.has(id);
              const name = (lang === "zh" ? COUNTRY_NAMES_ZH[id] : COUNTRY_NAMES[id]) ?? "";
              const region = MERGED_REGIONS[id];
              const isHovered = region ? hoveredRegion === region : false;
              const baseFill = visited ? colors.visited : wishlist ? colors.wishlist : colors.notYet;
              const hoverFill = visited ? colors.visitedHover : wishlist ? colors.wishlistHover : colors.notYetHover;
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill={isHovered ? hoverFill : baseFill}
                  stroke={colors.border}
                  strokeWidth={0.5}
                  strokeOpacity={0.9}
                  fillOpacity={isHovered ? 0.9 : 0.7}
                  onMouseEnter={(e) => {
                    if (region) setHoveredRegion(region);
                    if (name) handleMouseMove(name, e as unknown as React.MouseEvent);
                  }}
                  onMouseMove={(e) => {
                    if (name) handleMouseMove(name, e as unknown as React.MouseEvent);
                  }}
                  onMouseLeave={() => {
                    setHoveredRegion(null);
                    setTooltip(null);
                  }}
                  style={{
                    default: { outline: "none" },
                    hover: region
                      ? { outline: "none" }
                      : { fill: hoverFill, outline: "none", fillOpacity: 0.9 },
                    pressed: { outline: "none" },
                  }}
                />
              );
            })
          }
        </Geographies>
      </ComposableMap>

      <div className="flex flex-wrap gap-5 px-4 py-1 border-t border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: colors.visited }} />
          <span className="text-xs text-gray-400 dark:text-gray-500">{t.legendVisited} ({VISITED.size})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: colors.wishlist }} />
          <span className="text-xs text-gray-400 dark:text-gray-500">{t.legendWishlist}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: colors.notYet }} />
          <span className="text-xs text-gray-400 dark:text-gray-500">{t.legendNotYet}</span>
        </div>
      </div>
    </div>
  );
}
