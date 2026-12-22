import { getCollection, type CollectionEntry } from "astro:content";
import { renderMediaCard } from "../../../utils/renderMediaCard";

interface Props {
    props: { post: CollectionEntry<"blog"> };
}

export const GET = ({ props }: Props) => {
    const { title, description } = props.post.data;
    return renderMediaCard(title, description);
};

export async function getStaticPaths() {
    const blogPosts = await getCollection("blog");
    return blogPosts.map((post) => ({
        params: { slug: post.slug },
        props: { post },
    }));
}
