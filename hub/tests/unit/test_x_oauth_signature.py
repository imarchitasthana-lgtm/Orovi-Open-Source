"""Tests for the X API v2 OAuth 1.0a request signing (RFC 5849)."""

from __future__ import annotations

from orovi.infrastructure.social.x_api_v2_provider import (
    _build_authorization_header,
    build_oauth_header,
    build_signature_base_string,
    sign_oauth_request,
)

# OAuth Core 1.0a Appendix A.5.1/A.5.2 worked example (the classic
# "vacation.jpg" vector) — pins the exact signature math against the
# published ``tR3+Ty81lMeYAr/Fid0kMTYa/WM=``.
RFC_OAUTH_PARAMS = {
    "oauth_consumer_key": "dpf43f3p2l4k3l03",
    "oauth_nonce": "kllo9940pd9333jh",
    "oauth_signature_method": "HMAC-SHA1",
    "oauth_timestamp": "1191242096",
    "oauth_token": "nnch734d00sl2jdk",
    "oauth_version": "1.0",
}
RFC_QUERY_PARAMS = {"file": "vacation.jpg", "size": "original"}
RFC_CONSUMER_SECRET = "kd94hf93k423kf44"
RFC_TOKEN_SECRET = "pfkkdhi9sl3r4s00"


def test_oauth_core_appendix_worked_example_signature() -> None:
    signature = sign_oauth_request(
        method="GET",
        base_url="http://photos.example.net/photos",
        oauth_params=RFC_OAUTH_PARAMS,
        consumer_secret=RFC_CONSUMER_SECRET,
        token_secret=RFC_TOKEN_SECRET,
        query_params=RFC_QUERY_PARAMS,
    )
    assert signature == "tR3+Ty81lMeYAr/Fid0kMTYa/WM="


def test_oauth_core_signature_base_string() -> None:
    base = build_signature_base_string(
        "GET",
        "http://photos.example.net/photos",
        {**RFC_OAUTH_PARAMS, **RFC_QUERY_PARAMS},
    )
    assert base == (
        "GET&http%3A%2F%2Fphotos.example.net%2Fphotos"
        "&file%3Dvacation.jpg"
        "%26oauth_consumer_key%3Ddpf43f3p2l4k3l03"
        "%26oauth_nonce%3Dkllo9940pd9333jh"
        "%26oauth_signature_method%3DHMAC-SHA1"
        "%26oauth_timestamp%3D1191242096"
        "%26oauth_token%3Dnnch734d00sl2jdk"
        "%26oauth_version%3D1.0"
        "%26size%3Doriginal"
    )


def test_percent_encoding_uses_oauth_safe_set() -> None:
    # ~ - . _ are left unencoded; everything else is percent-encoded.
    from orovi.infrastructure.social.x_api_v2_provider import _percent_encode

    assert _percent_encode("~-._") == "~-._"
    assert _percent_encode("a b&c=d") == "a%20b%26c%3Dd"
    assert _percent_encode("https://orovi.app/?q=1") == "https%3A%2F%2Forovi.app%2F%3Fq%3D1"


def test_authorization_header_contains_all_oauth_params() -> None:
    params = {
        "oauth_consumer_key": "key",
        "oauth_nonce": "nonce",
        "oauth_signature": "sig==",
        "oauth_timestamp": "137131201",
        "oauth_version": "1.0",
    }
    header = _build_authorization_header(params)
    assert header.startswith("OAuth ")
    for name, value in params.items():
        # Values are percent-encoded (RFC 5849 §3.5.2) — ``=`` becomes %3D.
        from orovi.infrastructure.social.x_api_v2_provider import _percent_encode

        assert f'{name}="{_percent_encode(value)}"' in header


def test_build_oauth_header_roundtrip() -> None:
    header = build_oauth_header(
        method="GET",
        base_url="http://photos.example.net/photos",
        oauth_params=RFC_OAUTH_PARAMS,
        consumer_secret=RFC_CONSUMER_SECRET,
        token_secret=RFC_TOKEN_SECRET,
        query_params=RFC_QUERY_PARAMS,
    )
    assert header.startswith("OAuth ")
    # The RFC vector signature percent-encoded into the header: + / = -> %2B %2F %3D.
    assert 'oauth_signature="tR3%2BTy81lMeYAr%2FFid0kMTYa%2FWM%3D"' in header
    # Every OAuth param is present and the query params never leak in.
    for name in RFC_OAUTH_PARAMS:
        assert f"{name}=" in header
    assert "file=" not in header


def test_signature_is_deterministic_for_fixed_inputs() -> None:
    first = sign_oauth_request(
        method="POST",
        base_url="https://api.x.com/2/tweets",
        oauth_params=RFC_OAUTH_PARAMS,
        consumer_secret="c",
        token_secret="t",
    )
    second = sign_oauth_request(
        method="POST",
        base_url="https://api.x.com/2/tweets",
        oauth_params=RFC_OAUTH_PARAMS,
        consumer_secret="c",
        token_secret="t",
    )
    assert first == second
