"""Launch SalesVision with: streamlit run app.py."""

import logging
from html import escape

import streamlit as st

from config.settings import get_settings
from src.database.db_manager import DatabaseManager
from src.ui.dashboard import NAVIGATION, render_page
from src.utils.exceptions import DatabaseError, SalesVisionError
from src.utils.logging_config import configure_logging

st.set_page_config(page_title="SalesVision | Sales Intelligence", page_icon=":material/monitoring:", layout="wide", initial_sidebar_state="auto")


def main() -> None:
    try:
        secrets = dict(st.secrets) if st.secrets else {}
    except (FileNotFoundError, st.errors.StreamlitSecretNotFoundError):
        secrets = {}
    try:
        settings = get_settings(secrets)
        settings.ensure_directories()
        configure_logging(settings.root / "outputs/logs")
    except SalesVisionError as exc:
        st.error(str(exc))
        return
    st.markdown(f"<style>{(settings.root / 'assets/dashboard.css').read_text(encoding='utf-8')}</style>", unsafe_allow_html=True)
    with st.sidebar:
        st.markdown('<div class="sv-brand"><div class="sv-logo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17l5-6 4 3 7-9"/><path d="M15 5h5v5"/></svg></div><div><div class="sv-brand-name">SalesVision</div><div class="sv-brand-subtitle">Sales intelligence</div></div></div>', unsafe_allow_html=True)
        st.markdown('<p class="sv-nav-label">WORKSPACE</p>', unsafe_allow_html=True)
        st.radio("Navigation", NAVIGATION, key="navigation", label_visibility="collapsed")
        st.divider()
        dataset = st.session_state.get("processed")
        if dataset is not None:
            st.markdown(f'<div class="sv-sidebar-dataset"><span class="sv-sidebar-dataset-label">Active dataset</span><strong>{escape(str(dataset.metadata.get("name", "User dataset")))}</strong><span>{escape(dataset.frequency)} · {len(dataset.series):,} periods</span></div>', unsafe_allow_html=True)
        else:
            st.caption("Load historical sales to begin.")
        st.caption("Sales Forecasting Using Python  \nAcademic project · Review 3")
    current = st.session_state["navigation"]
    dataset = st.session_state.get("processed")
    status = f"{int(dataset.observed_mask.sum()):,} observed periods" if dataset is not None else "No dataset selected"
    st.markdown(f'<div class="sv-workspace-bar"><span>Workspace <span class="sv-breadcrumb-separator">/</span> <strong>{escape(current)}</strong></span><span class="sv-workspace-status"><span class="sv-status-dot {"is-ready" if dataset is not None else ""}"></span>{escape(status)}</span></div>', unsafe_allow_html=True)
    try:
        database = DatabaseManager(settings.database_path)
    except DatabaseError as exc:
        database = None
        st.warning(f"{exc} Analysis, forecasting and report downloads remain available; history saving is unavailable until the path is corrected.")
    try:
        render_page(st.session_state["navigation"], settings, database)
    except SalesVisionError as exc:
        st.error(str(exc))
    except Exception:
        logging.getLogger("salesvision").exception("Unexpected core UI failure on page %s", st.session_state.get("navigation"))
        st.error("This operation could not be completed. Review the selected data/settings and local application logs.")


if __name__ == "__main__":
    main()
