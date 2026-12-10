import { Image, View } from "react-native";

import { neon } from "@/theme/colors";
import { imageGlowStyle } from "@/theme/glow";

/** Złota korona szczęśliwca (ekran 4). Korzysta z crown.png dołączonego do repo. */
export function Crown({ size = 120 }: { size?: number }) {
  return (
    <View
      style={imageGlowStyle({ color: neon.gold, elevation: 12, opacity: 0.9, radius: 26 })}
    >
      <Image
        resizeMode="contain"
        source={require("../../crown.png")}
        style={{ height: size, width: size }}
      />
    </View>
  );
}
