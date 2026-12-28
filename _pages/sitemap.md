---
layout: archive
title: "Sitemap"
permalink: /sitemap/
author_profile: true
---

{% include base_path %}

A list of the pages on this site. There is also an [XML version]({{ base_path }}/sitemap.xml) for search engines.

<h2>Pages</h2>
{% for post in site.pages %}
  {% if post.title and post.url != "/404.html" and post.url != "/sitemap/" %}
    {% include archive-single.html %}
  {% endif %}
{% endfor %}

{% for collection in site.collections %}
  {% if collection.output and collection.label != "posts" and collection.docs.size > 0 %}
  <h2>{{ collection.label | capitalize }}</h2>
  {% for post in collection.docs %}
    {% include archive-single.html %}
  {% endfor %}
  {% endif %}
{% endfor %}
