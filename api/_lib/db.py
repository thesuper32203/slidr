import os

import psycopg2
from psycopg2.extras import RealDictCursor

DATABASE_URL = os.environ.get("DATABASE_URL")


def _run(sql, params=(), fetch=None, commit=False):
    conn = psycopg2.connect(DATABASE_URL, sslmode="require")
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql, params)
            result = None
            if fetch == "one":
                result = cur.fetchone()
            elif fetch == "all":
                result = cur.fetchall()
            if commit:
                conn.commit()
            return result
    finally:
        conn.close()


# --- Auth -------------------------------------------------------------------

def user_id_for_token(token):
    if not token:
        return None
    row = _run(
        'select "userId" as uid from "oauthAccessToken" '
        'where "accessToken" = %s and "accessTokenExpiresAt" > now()',
        (token,),
        fetch="one",
    )
    return row["uid"] if row else None


def get_user(user_id):
    return _run('select id, email, name from "user" where id = %s', (user_id,), fetch="one")


# --- Albums (the user's picture collections) --------------------------------

def list_albums(user_id):
    return _run(
        """
        select a.id, a.name, a.search_query, a.created_at,
               (select count(*) from images i where i.album_id = a.id) as image_count
          from albums a
         where a.user_id = %s
         order by a.created_at desc
        """,
        (user_id,),
        fetch="all",
    )


def get_album(album_id, user_id):
    return _run(
        "select id, name, search_query, created_at from albums where id = %s and user_id = %s",
        (album_id, user_id),
        fetch="one",
    )


def get_images(album_id, user_id):
    return _run(
        """
        select id, storage_path, source_url, width, height, position
          from images
         where album_id = %s and user_id = %s
         order by position asc, created_at asc
        """,
        (album_id, user_id),
        fetch="all",
    )


def add_image(album_id, user_id, storage_path, source_url=None):
    return _run(
        "insert into images (album_id, user_id, storage_path, source_url) "
        "values (%s, %s, %s, %s) returning id, storage_path, source_url",
        (album_id, user_id, storage_path, source_url),
        fetch="one",
        commit=True,
    )


def create_album(user_id, name, search_query=None):
    return _run(
        "insert into albums (user_id, name, search_query) values (%s, %s, %s) "
        "returning id, name, search_query, created_at",
        (user_id, name, search_query or None),
        fetch="one",
        commit=True,
    )
