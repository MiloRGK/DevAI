// Utility functions extracted during refactoring
export const stringUtils = {
    capitalize: (str) => str.charAt(0).toUpperCase() + str.slice(1),
    slugify: (str) => str.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    truncate: (str, length) => str.length > length ? str.slice(0, length) + '...' : str
};

export const arrayUtils = {
    chunk: (arr, size) => {
        const chunks = [];
        for (let i = 0; i < arr.length; i += size) {
            chunks.push(arr.slice(i, i + size));
        }
        return chunks;
    },
    unique: (arr) => [...new Set(arr)],
    groupBy: (arr, key) => {
        return arr.reduce((groups, item) => {
            const group = item[key];
            groups[group] = groups[group] || [];
            groups[group].push(item);
            return groups;
        }, {});
    }
};