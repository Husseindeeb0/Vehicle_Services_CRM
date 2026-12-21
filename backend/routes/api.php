<?php

// Load the routes of every feature.
foreach (glob(app_path('Features/*/routes.php')) as $featureRoutes) {
    require $featureRoutes;
}
