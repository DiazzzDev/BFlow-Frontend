import { useEffect } from "react";

const APPLICATION_NAME = "BFlow Studio";

export function useDocumentTitle(pageTitle?: string, keepOnUnmount = false) {
    useEffect(() => {
        const defaultTitle = APPLICATION_NAME;
        document.title = pageTitle ? `${pageTitle} | ${APPLICATION_NAME}` : defaultTitle;

        return () => {
            if (!keepOnUnmount) {
                document.title = defaultTitle;
            }
        };
    }, [pageTitle, keepOnUnmount]);
}
