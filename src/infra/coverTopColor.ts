/**
 * 封面取色（只读一条色带）：用于「背景是封面」的页面判断顶栏文字该走深色还是浅色
 *
 * 和 `bakeCoverBitmap` 的取色是两件事：那里要烘焙整张背景位图、顺手算平均色与主色调；
 * 这里只想知道**顶部那一条**有多亮，故把源图顶部色带压到 8×8 读像素，不解码全屏位图、
 * 不落盘
 */
import {
    ColorType,
    FilterMode,
    MipmapMode,
    Skia,
    type SkImage,
    type SkPaint,
    type SkSurface,
} from '@shopify/react-native-skia';

/** 采样边长：64 个像素足够定明暗方向 */
const SAMPLE_SIZE = 8;
/**
 * 取样的是封面的顶部这一条：顶栏（收起键 / 来自 X / ⋮）压在这里，
 * 下面的渐隐已经厚到不影响文字
 */
const TOP_BAND_RATIO = 0.3;

/** 读封面顶部色带的平均色；读不到时返回 null，调用方自行兜底 */
export async function sampleCoverTopColor(
    uri: string,
): Promise<{ r: number; g: number; b: number } | null> {
    let image: SkImage | null = null;
    let surface: SkSurface | null = null;
    let paint: SkPaint | null = null;
    try {
        const data = await Skia.Data.fromURI(uri);
        image = Skia.Image.MakeImageFromEncoded(data);
        if (!image) {
            return null;
        }
        surface = Skia.Surface.MakeOffscreen(SAMPLE_SIZE, SAMPLE_SIZE);
        if (!surface) {
            return null;
        }
        paint = Skia.Paint();
        const canvas = surface.getCanvas();
        canvas.clear(Skia.Color('#ffffff'));
        canvas.drawImageRectOptions(
            image,
            Skia.XYWHRect(
                0,
                0,
                image.width(),
                Math.max(1, image.height() * TOP_BAND_RATIO),
            ),
            Skia.XYWHRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE),
            FilterMode.Linear,
            MipmapMode.Linear,
            paint,
        );
        surface.flush();
        const sampled = surface.makeImageSnapshot();
        const pixels = sampled.readPixels(0, 0, {
            width: SAMPLE_SIZE,
            height: SAMPLE_SIZE,
            colorType: ColorType.RGBA_8888,
            alphaType: sampled.getImageInfo().alphaType,
        });
        sampled.dispose();
        if (!pixels) {
            return null;
        }
        let red = 0;
        let green = 0;
        let blue = 0;
        let count = 0;
        for (let index = 0; index + 3 < pixels.length; index += 4) {
            red += pixels[index]!;
            green += pixels[index + 1]!;
            blue += pixels[index + 2]!;
            count += 1;
        }
        if (count === 0) {
            return null;
        }
        return { r: red / count, g: green / count, b: blue / count };
    } catch {
        return null;
    } finally {
        paint?.dispose();
        surface?.dispose();
        image?.dispose();
    }
}
