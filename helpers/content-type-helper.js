class ContentTypeHelper {

    // Returns all elements of a content type, replacing each snippet element
    // with the elements defined in the referenced content type snippet.
    // Snippets cannot contain other snippets in Kontent.ai, but nested
    // snippet references are expanded recursively (with a cycle guard) so
    // text/rich text elements inside snippets are not missed.
    static async getAllElements(type, client) {
        const allElements = [];

        const expandElements = async (elements, seenSnippets) => {
            for (const element of elements || []) {
                if (element.type !== 'snippet') {
                    allElements.push(element);
                    continue;
                }

                const snippet = element.snippet;
                if (!snippet) {
                    continue;
                }

                const snippetKey = snippet.id || snippet.codename || snippet.external_id;
                if (!snippetKey || seenSnippets.has(snippetKey)) {
                    continue;
                }
                seenSnippets.add(snippetKey);

                const query = client.viewContentTypeSnippet();
                let response;
                if (snippet.id) {
                    response = await query.byTypeId(snippet.id).toPromise();
                } else if (snippet.codename) {
                    response = await query.byTypeCodename(snippet.codename).toPromise();
                } else {
                    response = await query.byTypeExternalId(snippet.external_id).toPromise();
                }

                await expandElements(response.data.elements, seenSnippets);
            }
        };

        await expandElements(type ? type.elements : [], new Set());
        return allElements;
    }
}

export default ContentTypeHelper;
