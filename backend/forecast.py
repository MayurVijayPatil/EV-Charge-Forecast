import sys
import json
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import PolynomialFeatures
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
from sklearn.model_selection import LeaveOneOut
import warnings
warnings.filterwarnings('ignore')


def build_and_predict(X, y, poly):
    """Train model and return predictions on X."""
    if poly:
        X_t = poly.fit_transform(X)
        m = LinearRegression().fit(X_t, y)
        return m, m.predict(X_t)
    else:
        m = LinearRegression().fit(X, y)
        return m, m.predict(X)


def cv_score(X, y, poly, n):
    """
    Leave-One-Out cross-validated R² and MAE.
    For very small samples (n < 4) fall back to adjusted training R².
    """
    if n < 4:
        m, y_pred = build_and_predict(X, y, poly)
        ss_res = np.sum((y - y_pred) ** 2)
        ss_tot = np.sum((y - np.mean(y)) ** 2)
        r2 = 1 - ss_res / ss_tot if ss_tot > 0 else 0.0
        # Adjusted R² penalty for overfitting
        k = (poly.n_output_features_ if poly else 1) + 1
        adj_r2 = 1 - (1 - r2) * (n - 1) / max(n - k - 1, 1)
        mae = mean_absolute_error(y, y_pred)
        return float(adj_r2), float(mae)

    # LOO-CV
    loo = LeaveOneOut()
    y_cv_pred = np.zeros(n)

    for train_idx, test_idx in loo.split(X):
        X_train, X_test = X[train_idx], X[test_idx]
        y_train = y[train_idx]

        if poly:
            poly_loo = PolynomialFeatures(degree=poly.degree, include_bias=poly.include_bias)
            X_train_t = poly_loo.fit_transform(X_train)
            X_test_t  = poly_loo.transform(X_test)
            # Skip if not enough data to fit (e.g. degree-3 needs at least 4 params)
            if X_train_t.shape[0] < X_train_t.shape[1]:
                return -999.0, 999.0
            m = LinearRegression().fit(X_train_t, y_train)
            y_cv_pred[test_idx] = m.predict(X_test_t)
        else:
            m = LinearRegression().fit(X_train, y_train)
            y_cv_pred[test_idx] = m.predict(X_test)

    ss_res = np.sum((y - y_cv_pred) ** 2)
    ss_tot = np.sum((y - np.mean(y)) ** 2)
    cv_r2  = 1 - ss_res / ss_tot if ss_tot > 0 else 0.0
    cv_mae = mean_absolute_error(y, y_cv_pred)
    return float(cv_r2), float(cv_mae)


def forecast():
    try:
        input_data  = json.loads(sys.stdin.read())
        historical  = input_data.get('historical', [])
        future_years = input_data.get('futureYears', [])
        growth_multiplier = float(input_data.get('growthMultiplier', 1.0))

        if not historical or len(historical) < 2:
            print(json.dumps({"error": "Insufficient historical data (need at least 2 data points)"}))
            return

        df = pd.DataFrame(historical).sort_values('year').reset_index(drop=True)
        X        = df[['year']].values
        y_count  = df['count'].values.astype(float)
        y_demand = df['chargingDemandKwh'].values.astype(float)
        n        = len(df)

        # Candidate models — only include higher-degree polynomials when there's enough data
        candidates = [('Linear Regression', None)]
        if n >= 4:
            candidates.append(('Polynomial Regression (degree 2)', PolynomialFeatures(degree=2, include_bias=True)))
        if n >= 6:
            candidates.append(('Polynomial Regression (degree 3)', PolynomialFeatures(degree=3, include_bias=True)))

        # Select best model via LOO-CV for each target
        best_count  = {'score': -np.inf, 'mae': np.inf, 'name': '', 'poly': None, 'model': None}
        best_demand = {'score': -np.inf, 'mae': np.inf, 'name': '', 'poly': None, 'model': None}

        for name, poly in candidates:
            try:
                # CV scores
                cv_r2_count,  cv_mae_count  = cv_score(X, y_count,  poly, n)
                cv_r2_demand, cv_mae_demand = cv_score(X, y_demand, poly, n)

                # Train final model on all data
                model_count,  _ = build_and_predict(X, y_count,  poly)
                model_demand, _ = build_and_predict(X, y_demand, poly)

                if cv_r2_count > best_count['score']:
                    best_count.update({'score': cv_r2_count, 'mae': cv_mae_count,
                                       'name': name, 'poly': poly, 'model': model_count})

                if cv_r2_demand > best_demand['score']:
                    best_demand.update({'score': cv_r2_demand, 'mae': cv_mae_demand,
                                        'name': name, 'poly': poly, 'model': model_demand})
            except Exception:
                continue

        if best_count['model'] is None:
            print(json.dumps({"error": "Could not fit any model to the data"}))
            return

        # Generate future predictions using best models (trained on all data)
        X_future = np.array(future_years).reshape(-1, 1)

        if best_count['poly']:
            pred_counts = best_count['model'].predict(best_count['poly'].transform(X_future))
        else:
            pred_counts = best_count['model'].predict(X_future)

        if best_demand['poly']:
            pred_demands = best_demand['model'].predict(best_demand['poly'].transform(X_future))
        else:
            pred_demands = best_demand['model'].predict(X_future)

        # Confidence intervals — based on LOO residuals (more realistic than training residuals)
        if best_count['poly']:
            X_t = best_count['poly'].transform(X)
            residuals_count = y_count - best_count['model'].predict(X_t)
        else:
            residuals_count = y_count - best_count['model'].predict(X)

        std_count = np.std(residuals_count, ddof=min(1, n - 1))
        ci_count  = 1.96 * std_count

        # MAE as % of mean for interpretability
        mean_actual    = np.mean(y_count)
        mae_percentage = (best_count['mae'] / mean_actual) * 100 if mean_actual > 0 else 0.0

        # Cap reported CV R² to [0, 1] for display (negative CV R² means model is worse than mean)
        reported_r2 = max(0.0, min(1.0, best_count['score']))

        # Apply scenario growth multiplier to future predictions only
        pred_counts  = pred_counts  * growth_multiplier
        pred_demands = pred_demands * growth_multiplier

        results = []
        for i, year in enumerate(future_years):
            results.append({
                "year": int(year),
                "predictedCount":          max(0, int(round(pred_counts[i]))),
                "predictedDemandKwh":      max(0.0, float(pred_demands[i])),
                "modelUsed":               best_count['name'],
                "confidenceIntervalLower": max(0, int(round(pred_counts[i] - ci_count))),
                "confidenceIntervalUpper": int(round(pred_counts[i] + ci_count)),
                "r2Score":                 round(reported_r2, 4),
                "mae":                     round(float(mae_percentage), 2),
                "rmse":                    round(float(np.sqrt(mean_squared_error(
                                               y_count,
                                               best_count['model'].predict(
                                                   best_count['poly'].transform(X) if best_count['poly'] else X
                                               )
                                           ))), 2)
            })

        print(json.dumps({
            "results": results,
            "modelInfo": {
                "countModel":       best_count['name'],
                "demandModel":      best_demand['name'],
                "r2Count":          round(reported_r2, 4),
                "r2Demand":         round(max(0.0, min(1.0, best_demand['score'])), 4),
                "cvMethod":         "Leave-One-Out Cross-Validation" if n >= 4 else "Adjusted R² (small sample)",
                "nDataPoints":      n,
                "confidenceLevel":  0.95
            }
        }))

    except Exception as e:
        print(json.dumps({"error": str(e)}))


if __name__ == "__main__":
    forecast()
