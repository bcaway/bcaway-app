import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import Svg, {
  Defs,
  RadialGradient,
  LinearGradient,
  Stop,
  ClipPath,
  Circle,
  Rect,
  Path,
  G,
} from 'react-native-svg';

export const BCAWAY_LOGO_ASSET = require('../../../assets/favicon.png');
export const BCAWAY_ICON_ASSET = require('../../../assets/icon.png');

interface BCAwayLogoProps {
  width?: number;
  color?: string;
  showText?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Renders the BCAway emblem freezing inside a festive glass snowglobe.
 * Preserves the exact 3-pill mark geometry coated in frost, snow caps, and icicles.
 */
export function BCAwayLogo({
  width = 80,
  color,
  showText = false,
  style,
}: BCAwayLogoProps) {
  const size = width;

  return (
    <View style={[styles.container, style]}>
      <Svg width={size} height={size} viewBox="0 0 512 512" fill="none">
        <Defs>
          <RadialGradient id="sgSky" cx="42%" cy="30%" r="72%">
            <Stop offset="0%" stopColor="#1E4B8F" />
            <Stop offset="48%" stopColor="#123266" />
            <Stop offset="85%" stopColor="#0B1F44" />
            <Stop offset="100%" stopColor="#071530" />
          </RadialGradient>
          <RadialGradient id="sgFrost" cx="50%" cy="82%" r="55%">
            <Stop offset="0%" stopColor="#BAE6FD" stopOpacity={0.55} />
            <Stop offset="55%" stopColor="#7DD3FC" stopOpacity={0.18} />
            <Stop offset="100%" stopColor="#7DD3FC" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="sgPill" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#93C5FD" />
            <Stop offset="28%" stopColor="#4A86E8" />
            <Stop offset="82%" stopColor="#2563EB" />
            <Stop offset="100%" stopColor="#1D4ED8" />
          </LinearGradient>
          <LinearGradient id="sgIcicle" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#E0F2FE" stopOpacity={0.96} />
            <Stop offset="55%" stopColor="#7DD3FC" stopOpacity={0.88} />
            <Stop offset="100%" stopColor="#BAE6FD" stopOpacity={0.45} />
          </LinearGradient>
          <LinearGradient id="sgSnow" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" />
            <Stop offset="65%" stopColor="#E0F2FE" />
            <Stop offset="100%" stopColor="#BAE6FD" />
          </LinearGradient>
          <LinearGradient id="sgShine" x1="18%" y1="8%" x2="72%" y2="85%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.65} />
            <Stop offset="35%" stopColor="#E0F2FE" stopOpacity={0.18} />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="sgBase" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#7F1D1D" />
            <Stop offset="25%" stopColor="#B91C1C" />
            <Stop offset="50%" stopColor="#DC2626" />
            <Stop offset="78%" stopColor="#B91C1C" />
            <Stop offset="100%" stopColor="#7F1D1D" />
          </LinearGradient>
          <LinearGradient id="sgGold" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#B45309" />
            <Stop offset="28%" stopColor="#FBBF24" />
            <Stop offset="52%" stopColor="#FDE68A" />
            <Stop offset="76%" stopColor="#F59E0B" />
            <Stop offset="100%" stopColor="#92400E" />
          </LinearGradient>
          <ClipPath id="sgClip">
            <Circle cx={256} cy={222} r={196} />
          </ClipPath>
        </Defs>

        <G clipPath="url(#sgClip)">
          <Circle cx={256} cy={222} r={196} fill="url(#sgSky)" />
          <Circle cx={256} cy={222} r={196} fill="url(#sgFrost)" />

          {/* Twinkling winter stars inside globe */}
          <Circle cx={145} cy={95} r={2.5} fill="#E0F2FE" opacity={0.85} />
          <Circle cx={215} cy={70} r={2} fill="#E0F2FE" opacity={0.75} />
          <Circle cx={310} cy={76} r={2.5} fill="#E0F2FE" opacity={0.8} />
          <Circle cx={375} cy={110} r={2.2} fill="#E0F2FE" opacity={0.75} />

          {/* Back snow hill */}
          <Path
            d="M48 340 Q160 302 260 330 Q365 298 465 338 L465 430 L48 430 Z"
            fill="#BAE6FD"
            opacity={0.75}
          />

          {/* Exact 3-pill BCAway mark frozen in ice */}
          <G transform="translate(105, 147) scale(0.37)">
            {/* Hanging icicles */}
            <Path d="M55 344 L68 418 L82 344 Z" fill="url(#sgIcicle)" />
            <Path d="M168 346 L183 438 L198 346 Z" fill="url(#sgIcicle)" />
            <Path d="M312 346 L325 424 L339 346 Z" fill="url(#sgIcicle)" />
            <Path d="M148 223 L158 265 L168 223 Z" fill="url(#sgIcicle)" />
            <Path d="M372 223 L384 278 L396 223 Z" fill="url(#sgIcicle)" />
            <Path d="M510 155 L521 224 L533 166 Z" fill="url(#sgIcicle)" />
            <Path d="M598 198 L611 278 L624 210 Z" fill="url(#sgIcicle)" />
            <Path d="M688 242 L698 302 L710 253 Z" fill="url(#sgIcicle)" />

            {/* Bottom pill */}
            <Rect
              x={0}
              y={229}
              width={409}
              height={119}
              rx={59.5}
              fill="url(#sgPill)"
              stroke="#E0F2FE"
              strokeWidth={6}
            />
            <Path
              d="M34 252 Q72 222 140 229 Q210 225 290 229 Q355 224 382 252 Q365 266 330 256 Q275 268 215 254 Q150 268 95 256 Q55 266 34 252 Z"
              fill="#FFFFFF"
              opacity={0.92}
            />

            {/* Middle pill */}
            <Rect
              x={90}
              y={106}
              width={409}
              height={119}
              rx={59.5}
              fill="url(#sgPill)"
              stroke="#E0F2FE"
              strokeWidth={6}
            />
            <Path
              d="M124 129 Q168 98 240 106 Q315 100 390 106 Q452 101 472 130 Q450 144 410 133 Q350 145 290 132 Q230 145 170 133 Q142 142 124 129 Z"
              fill="#FFFFFF"
              opacity={0.95}
            />

            {/* Tilted pill */}
            <G transform="rotate(27, 629.5, 125.3)">
              <Rect
                x={425}
                y={66}
                width={409}
                height={119}
                rx={59.5}
                fill="url(#sgPill)"
                stroke="#E0F2FE"
                strokeWidth={6}
              />
              <Path
                d="M460 88 Q505 60 585 66 Q665 62 745 66 Q792 65 808 92 Q784 105 745 94 Q685 106 620 93 Q555 106 495 94 Q472 100 460 88 Z"
                fill="#FFFFFF"
                opacity={0.95}
              />
            </G>
          </G>

          {/* Foreground snow floor */}
          <Path
            d="M52 352 Q155 322 256 342 Q360 322 460 352 L460 432 L52 432 Z"
            fill="url(#sgSnow)"
          />

          {/* Snowflakes & crystals */}
          <Circle cx={105} cy={175} r={5} fill="#FFFFFF" opacity={0.9} />
          <Circle cx={145} cy={272} r={4} fill="#FFFFFF" opacity={0.85} />
          <Circle cx={278} cy={128} r={5.5} fill="#FFFFFF" opacity={0.92} />
          <Circle cx={360} cy={252} r={5} fill="#FFFFFF" opacity={0.88} />
          <Circle cx={406} cy={180} r={4.5} fill="#FFFFFF" opacity={0.85} />
          <Circle cx={215} cy={312} r={5} fill="#FFFFFF" opacity={0.9} />
          <Circle cx={310} cy={318} r={4} fill="#FFFFFF" opacity={0.85} />
          <Path
            d="M155 112 L155 132 M145 122 L165 122 M148 115 L162 129 M162 115 L148 129"
            stroke="#FFFFFF"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={0.9}
          />
          <Path
            d="M368 140 L368 158 M359 149 L377 149 M362 143 L374 155 M374 143 L362 155"
            stroke="#E0F2FE"
            strokeWidth={2.5}
            strokeLinecap="round"
            opacity={0.9}
          />

          {/* Inner frost condensation & glass highlights */}
          <Circle
            cx={256}
            cy={222}
            r={193}
            fill="none"
            stroke="#E0F2FE"
            strokeWidth={10}
            opacity={0.32}
          />
          <Path
            d="M102 142 A180 180 0 0 1 288 46"
            fill="none"
            stroke="url(#sgShine)"
            strokeWidth={18}
            strokeLinecap="round"
          />
          <Path
            d="M356 338 A162 162 0 0 0 418 258"
            fill="none"
            stroke="#BAE6FD"
            strokeWidth={8}
            strokeLinecap="round"
            opacity={0.32}
          />
        </G>

        {/* Glass sphere rim */}
        <Circle
          cx={256}
          cy={222}
          r={196}
          fill="none"
          stroke="#93C5FD"
          strokeWidth={6}
          opacity={0.95}
        />
        <Circle
          cx={256}
          cy={222}
          r={192}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={2.5}
          opacity={0.7}
        />

        {/* Festive crimson & gold pedestal base */}
        <Path
          d="M118 386 Q256 410 394 386 L404 404 Q256 428 108 404 Z"
          fill="url(#sgGold)"
        />
        <Path
          d="M114 400 Q256 426 398 400 L420 454 Q256 478 92 454 Z"
          fill="url(#sgBase)"
        />
        <Path
          d="M92 450 Q256 474 420 450 L424 462 Q256 486 88 462 Z"
          fill="url(#sgGold)"
        />
        <Path
          d="M120 386 Q165 400 206 394 Q256 405 308 395 Q350 400 392 386 Q376 398 340 402 Q298 409 256 406 Q212 409 172 402 Q136 398 120 386 Z"
          fill="#FFFFFF"
          opacity={0.95}
        />
        {/* Holly & golden berries on pedestal */}
        <G transform="translate(256, 435)">
          <Path d="M-20 -3 Q-11 -13 0 -3 Q-10 7 -20 -3 Z" fill="#16A34A" />
          <Path d="M20 -3 Q11 -13 0 -3 Q10 7 20 -3 Z" fill="#15803D" />
          <Circle cx={-4} cy={1} r={4.5} fill="#FDE047" />
          <Circle cx={4.5} cy={1.5} r={4} fill="#FBBF24" />
          <Circle cx={0} cy={-4} r={4.5} fill="#FEF08A" />
        </G>
      </Svg>

      {showText && (
        <Text style={[styles.brandText, color ? { color } : null]}>BCAway</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    marginTop: 10,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
});
