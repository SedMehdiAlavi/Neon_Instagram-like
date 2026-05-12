from rest_framework.pagination import CursorPagination, PageNumberPagination


class FeedCursorPagination(CursorPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 50
    cursor_query_param = "cursor"
    ordering = ("-created_at", "-id")


class SearchPageNumberPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 50


class StoryCursorPagination(CursorPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50
    cursor_query_param = "cursor"
    ordering = ("-created_at", "-id")