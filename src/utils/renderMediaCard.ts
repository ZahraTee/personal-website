import { readFile } from "node:fs/promises";
import { findLargestUsableFontSize } from "@altano/satori-fit-text";
import satori from "satori";
import sharp from "sharp";
import { SITE_URL } from "../consts";

const width = 1200;
const height = 630;
const padding = 80;
const contentWidth = width - padding * 2;
const lineHeight = 1.08;

const cardFont = readFile("./public/fonts/ApfelGrotezk-Regular.woff").then(
    (data) => ({ name: "Apfel Grotezk", data, weight: 400 as const }),
);

export async function renderMediaCard(title: string, description: string) {
    const font = await cardFont;
    const titleFontSize = await findLargestUsableFontSize({
        text: title,
        font,
        maxWidth: contentWidth,
        maxHeight: 240,
        maxFontSize: 104,
        lineHeight,
    });

    const svg = await satori(
        {
            type: "div",
            props: {
                style: {
                    display: "flex",
                    flexDirection: "column",
                    width,
                    height,
                    padding: `64px ${padding}px 56px`,
                    backgroundColor: "#ccaacc",
                    color: "#000",
                    fontFamily: font.name,
                },
                children: [
                    {
                        type: "div",
                        props: {
                            style: {
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "center",
                                flex: 1,
                            },
                            children: [
                                {
                                    type: "h1",
                                    props: {
                                        style: {
                                            fontSize: titleFontSize,
                                            lineHeight,
                                            fontWeight: 400,
                                            margin: 0,
                                        },
                                        children: title,
                                    },
                                },
                                {
                                    type: "p",
                                    props: {
                                        style: {
                                            fontSize: 36,
                                            lineHeight: 1.25,
                                            lineClamp: 3,
                                            margin: "20px 0 0",
                                        },
                                        children: description,
                                    },
                                },
                            ],
                        },
                    },
                    {
                        type: "div",
                        props: {
                            style: {
                                display: "flex",
                                borderTop: "2px solid #00000066",
                                paddingTop: 20,
                                fontSize: 32,
                            },
                            children: new URL(SITE_URL).hostname,
                        },
                    },
                ],
            },
        },
        { width, height, fonts: [font] },
    );

    const png = await sharp(Buffer.from(svg)).png().toBuffer();
    return new Response(new Uint8Array(png), {
        headers: { "Content-Type": "image/png" },
    });
}
