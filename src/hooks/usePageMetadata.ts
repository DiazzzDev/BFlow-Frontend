import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { useDocumentTitle } from "./useDocumentTitle";

const SITE_URL = "https://www.bflow-studio.com";
const SOCIAL_IMAGE_URL = `${SITE_URL}/bimi.svg`;

interface PageMetadata {
    title: string;
    description: string;
    noIndex?: boolean;
}

const setMetaContent = (selector: string, content: string) => {
    const meta = document.head.querySelector<HTMLMetaElement>(selector);

    if (meta) {
        meta.content = content;
    }
};

/** Keeps document metadata in sync with client-side route changes. */
export function usePageMetadata({ title, description, noIndex = false }: PageMetadata) {
    const { i18n } = useTranslation();
    useDocumentTitle(title);

    useEffect(() => {
        const canonicalUrl = new URL(window.location.pathname, SITE_URL).toString();
        const documentTitle = `${title} | BFlow Studio`;
        const locale = i18n.resolvedLanguage?.startsWith("en") ? "en_US" : "es_ES";

        document.documentElement.lang = locale === "en_US" ? "en" : "es";
        setMetaContent('meta[name="description"]', description);
        setMetaContent('meta[name="robots"]', noIndex ? "noindex, nofollow" : "index, follow");
        setMetaContent('meta[property="og:title"]', documentTitle);
        setMetaContent('meta[property="og:description"]', description);
        setMetaContent('meta[property="og:url"]', canonicalUrl);
        setMetaContent('meta[property="og:locale"]', locale);

        setMetaContent('meta[property="og:image"]', SOCIAL_IMAGE_URL);
        setMetaContent('meta[property="og:image:alt"]', "Logo de BFlow Studio");
        setMetaContent('meta[name="twitter:title"]', documentTitle);
        setMetaContent('meta[name="twitter:description"]', description);
        setMetaContent('meta[name="twitter:image"]', SOCIAL_IMAGE_URL);
        setMetaContent('meta[name="twitter:image:alt"]', "Logo de BFlow Studio");

        const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
        if (canonical) {
            canonical.href = canonicalUrl;
        }
    }, [description, i18n.resolvedLanguage, noIndex, title]);
}
