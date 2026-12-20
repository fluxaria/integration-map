export interface Pagination {
    limit: number;
    offset: number;
}

export interface Paginated<T> {
    data: T[];
    total: number;
}
