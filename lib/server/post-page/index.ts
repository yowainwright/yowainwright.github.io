import fs from "node:fs";
import path from "node:path";
import { serialize } from "next-mdx-remote/serialize";
import type { MDXRemoteSerializeResult } from "next-mdx-remote";
import { ensureArray } from "../../client/utils";
import { DEFAULT_OG_IMAGE, OG_IMAGE_DIR } from "../../components/OgMeta/constants";
import {
  addHeadingClass,
  getAllPosts,
  getSinglePost,
  getShikiRehypeOptions,
  markdownToHtml,
} from "../markdown";
import type { PostFrontmatter } from "../markdown/types";
import { remarkMermaidAssets } from "../markdown/remark-mermaid-assets";
import { hasDiagramAssets, isRecord, withBuildCache } from "../markdown/build-cache";

export type PostPageFrontmatter = Omit<PostFrontmatter, "description" | "meta"> & {
  description: string | null;
  meta: string | null;
  tags: string[];
};

export type PostPageProps = {
  content: string | null;
  frontmatter: PostPageFrontmatter;
  isMdx: boolean;
  mdxSource: MDXRemoteSerializeResult | null;
  ogImagePath: string;
  slug: string;
  wordCount: number;
};

export type MdxAstNode = {
  attributes?: Array<{
    name?: string;
    type?: string;
    value?: unknown;
  }>;
  children?: MdxAstNode[];
  data?: {
    hProperties?: Record<string, unknown>;
  };
  depth?: number;
  name?: string;
  type?: string;
  value?: string;
};

type MdxTableTitleState = {
  children: MdxAstNode[];
  pendingTitle: string;
  pendingTitleNode: MdxAstNode | null;
};

export const getMdxAstText = (node: MdxAstNode): string => {
  if (typeof node.value === "string") return node.value;
  if (!node.children) return "";

  return node.children.map(getMdxAstText).join("");
};

export const hasMdxClassName = (node: MdxAstNode, className: string) =>
  node.attributes?.some(
    (attribute) =>
      attribute.name === "className" &&
      typeof attribute.value === "string" &&
      attribute.value.split(/\s+/).includes(className),
  ) || false;

export const isMdxTableTitle = (node: MdxAstNode) => {
  const isLegacyTableTitle =
    node.type === "mdxJsxFlowElement" &&
    node.name === "p" &&
    hasMdxClassName(node, "post__table-title");
  const isHeadingTableTitle = node.type === "heading" && node.depth === 3;

  return isLegacyTableTitle || isHeadingTableTitle;
};

const attachTableMetadata = (node: MdxAstNode, name: string, value: string) => {
  node.data = Object.assign({}, node.data, {
    hProperties: Object.assign({}, node.data?.hProperties, {
      [name]: value,
    }),
  });
};

const flushPendingTitle = (state: MdxTableTitleState): MdxTableTitleState => {
  if (!state.pendingTitleNode) return state;

  return {
    children: state.children.concat(state.pendingTitleNode),
    pendingTitle: "",
    pendingTitleNode: null,
  };
};

const processMdxTableTitleNode = (
  state: MdxTableTitleState,
  node: MdxAstNode,
): MdxTableTitleState => {
  const previous = state.children.at(-1);
  const isCaption = node.type === "mdxJsxFlowElement" && node.name === "figcaption";
  const followsTable = previous?.type === "table";
  const isTableCaption = isCaption && followsTable;
  if (isTableCaption) {
    attachTableMetadata(previous, "data-caption", getMdxAstText(node).trim());
    return state;
  }

  if (isMdxTableTitle(node)) {
    const flushedState = flushPendingTitle(state);

    return {
      children: flushedState.children,
      pendingTitle: getMdxAstText(node).trim(),
      pendingTitleNode: node,
    };
  }

  const isTitledTable = state.pendingTitleNode !== null && node.type === "table";
  if (isTitledTable) {
    attachTableMetadata(node, "data-title", state.pendingTitle);

    return {
      children: state.children.concat(node),
      pendingTitle: "",
      pendingTitleNode: null,
    };
  }

  const flushedState = flushPendingTitle(state);
  return Object.assign({}, flushedState, {
    children: flushedState.children.concat(node),
  });
};

export function remarkMdxTableTitles() {
  return (tree: MdxAstNode) => {
    if (!tree.children) return;

    const initialState: MdxTableTitleState = {
      children: [],
      pendingTitle: "",
      pendingTitleNode: null,
    };
    const finalState = flushPendingTitle(
      tree.children.reduce(processMdxTableTitleNode, initialState),
    );

    tree.children = finalState.children;
  };
}

const getPostOgImagePath = (slug: string) => {
  const candidateOgImagePath = `${OG_IMAGE_DIR}/${slug}/1.png`;
  const candidatePublicPath = path.join(
    process.cwd(),
    "public",
    candidateOgImagePath.replace(/^\//, ""),
  );

  return fs.existsSync(candidatePublicPath) ? candidateOgImagePath : DEFAULT_OG_IMAGE;
};

const sanitizeFrontmatter = (frontmatter: PostFrontmatter): PostPageFrontmatter =>
  Object.assign({}, frontmatter, {
    description: frontmatter.description || null,
    meta: frontmatter.meta || null,
    tags: ensureArray(frontmatter.tags),
  });

const getMermaidLaunchOptions = () => {
  const executablePath = process.env.MERMAID_BROWSER_PATH;

  return executablePath ? { executablePath } : undefined;
};

export const buildPostStaticPaths = (contentDir = "content") => {
  const paths = getAllPosts(contentDir).map(({ slug }) => `/${slug}`);
  return {
    paths,
    fallback: false,
  };
};

export const buildPostStaticProps = async (
  slug: string,
  contentDir = "content",
): Promise<{ props: PostPageProps }> => {
  const data = getSinglePost(slug, contentDir);
  const ogImagePath = getPostOgImagePath(slug);
  const wordCount = (data.content || "").split(/\s+/).filter(Boolean).length;
  const frontmatter = sanitizeFrontmatter(data.frontmatter);

  if (data.isMdx) {
    const rehypeShiki = (await import("@shikijs/rehype")).default;
    const remarkGfm = (await import("remark-gfm")).default;
    const rehypeSlug = (await import("rehype-slug")).default;
    const rehypeAutolinkHeadings = (await import("rehype-autolink-headings")).default;
    const source = data.content || "";
    const compile = () => serialize(source, {
      mdxOptions: {
        remarkPlugins: [
          remarkGfm,
          remarkMdxTableTitles,
          [remarkMermaidAssets, { postSlug: slug, launchOptions: getMermaidLaunchOptions() }],
        ],
        rehypePlugins: [
          rehypeSlug,
          addHeadingClass,
          [
            rehypeAutolinkHeadings,
            {
              behavior: "append",
              properties: {
                className: ["heading-icon-placeholder"],
                ariaLabel: "Link to section",
              },
              content: [],
            },
          ],
          [rehypeShiki, getShikiRehypeOptions()],
        ],
      },
    });
    const input = JSON.stringify([slug, source]);
    const mdxSource = await withBuildCache("mdx", input, compile, isCachedMdxSource);

    return {
      props: Object.assign({}, data, {
        content: null,
        frontmatter,
        isMdx: true,
        mdxSource,
        ogImagePath,
        wordCount,
      }),
    };
  }

  const content = await markdownToHtml(data.content || "");
  return {
    props: Object.assign({}, data, {
      content,
      frontmatter,
      isMdx: false,
      mdxSource: null,
      ogImagePath,
      wordCount,
    }),
  };
};

function isCachedMdxSource(value: unknown): value is MDXRemoteSerializeResult {
  if (!isRecord(value)) return false;
  const source = value.compiledSource;
  const hasSource = typeof source === "string";
  if (!hasSource) return false;
  const hasMetadata = isRecord(value.scope) && isRecord(value.frontmatter);
  return hasMetadata && hasDiagramAssets(source);
}
